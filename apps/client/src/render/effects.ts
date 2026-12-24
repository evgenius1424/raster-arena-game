import { blastRagdoll } from './ragdoll'
import { blastProps, nudgeProps } from './props'
import { blastGarland } from './garland'
import { advance, acquire, releaseMissing, profiles, type Strip } from './trails'
import { quality } from './quality'
import { hitFace, ringDiameter, createMarks, clearMarks, mark } from './combat'
import { drawWeather, waterSpray } from './weather'
import { activeLights, flash, drawLights, trackLight } from './lights'
import * as PIXI from 'pixi.js'
import { Settings } from '../core/settings'
import { WeaponId } from '../core/weaponId'
import { Projectiles, type Projectile } from '../game/projectiles'
import { Physics, PhysicsConstants } from '../game/physics'
import { aimLine, beams, projectiles, ragdolls, renderer, theme } from './app'
import { getRenderPosition, getView, shake } from './camera'
import { now as clockNow, drawTimed, type Aged, type Timed } from './clock'
import { visualRandom } from './random'
import { canvasTexture } from './textures'
import { FX, burst, emit, rand, updateFx } from './fx'
import type { Point, ProjectileFx, ProjectileKind, SolidGrid } from '../themes/types'
import type { Player } from '../game/player'
import type { ContactEvent, RigRoot } from './rig'
import type { Remote } from './sprites'

const CROUCH_Y_OFFSET = 4
const RETICLE_RADIUS = 3
const MUZZLE_SNAP = 10
const RETICLE_REACH = 64
const WEAPONS_WITHOUT_RETICLE = new Set<number>([WeaponId.GAUNTLET, WeaponId.SHAFT])
const METALS = new Set<string>(['steel', 'iron', 'hazard', 'furnace', 'pipes', 'moonsilver'])
const PELLET_SPARK_BUDGET = 5
const BEAM_LIFE = 10
const BEAM_FADE = 4

export interface RailShot {
    startX: number
    startY: number
    trace: Point
}

export interface ImpactOptions {
    radius?: number
    dx?: number
    dy?: number
}

export interface MeleeOptions {
    maxAge?: number
    followPlayer?: Player | null
    weaponTipOffset?: number
}

interface Segment {
    x1: number
    y1: number
    x2: number
    y2: number
}

interface RailBeam extends Timed, Segment {}

interface HeldBeam extends Timed {
    player: Player
}

interface MeleeSpark extends Timed, Point {
    followPlayer: Player | null
    weaponTipOffset: number
}

interface Muzzle extends Point {
    aimX: number
    aimY: number
    t: number
}

const rails: RailBeam[] = [],
    shafts: HeldBeam[] = [],
    melee: MeleeSpark[] = []
const state = { focus: null as Player | null, players: [] as Player[], pellets: 0 }
const pools = { body: [] as PIXI.Sprite[], glow: [] as PIXI.Sprite[] }
const projectileTextures = new Map<string, PIXI.Texture>()
const reticle = { glow: null as PIXI.Sprite | null, bloom: 0, cooldown: 0, last: 0 }
const strips: Strip[] = [],
    art = {} as Record<ProjectileKind, PIXI.Texture>
const muzzles = new Map<number, Muzzle>()

const SMOKE_SPACING = 8
const energyLight = { radius: 46, attack: 0, decay: 110, power: 0.32 }
const tones: Record<string, number> = {
    brick: 0x967975,
    steel: 0xffbc68,
    iron: 0xff994f,
    stone: 0xc2b1a3,
    concrete: 0xc5c6cb,
    root: 0xd49758,
    moonsilver: 0xd6e6ff,
    books: 0xe0b078,
    hazard: 0xffc765,
    furnace: 0xff9a4a,
    pipes: 0xffb27a,
    ice: 0xbfeaff,
    gingerbread: 0xd99a62,
    lacquer: 0xe08a5c,
    bamboo: 0xc3c47e,
    indigo: 0x8fa9c9,
    walnut: 0xc79a62,
    madder: 0xdc7954,
    malachite: 0x7fb8a6,
    reef: 0xc3c7b6,
    nacre: 0xd3d4c2,
    timber: 0xa78463,
    branches: 0xb8605a,
    mosaic: 0x6fb0aa,
}
const marks = createMarks()
const markLayer = new PIXI.Container()
let grid: SolidGrid | null = null
export function setEffectGrid(map: SolidGrid) {
    grid = map
    beams.blendMode = theme.fx.rail.edge == null ? 'add' : 'normal'
    clearMarks(marks)
    if (!markLayer.parent) {
        projectiles.parent!.addChildAt(markLayer, projectiles.parent!.getChildIndex(projectiles))
        const stain = markTexture()
        for (const slot of marks.slots) {
            slot.sprite = new PIXI.Sprite(stain)
            slot.sprite.visible = false
            markLayer.addChild(slot.sprite)
        }
    }
    markLayer.visible = false
    releaseMissing(strips)
    const density = getView().density
    for (const kind of Object.keys(profiles) as ProjectileKind[]) {
        const key = `${theme.id}:${kind}:${density}`
        if (!projectileTextures.has(key))
            projectileTextures.set(key, canvasTexture(theme.projectile(kind, density).canvas))
        art[kind] = projectileTextures.get(key)!
    }
    if (!strips.length)
        for (let i = 0; i < 96; i++) {
            const sprite = new PIXI.Sprite(FX.strip)
            sprite.anchor.set(1, 0.5)
            sprite.visible = false
            sprite.blendMode = 'add'
            projectiles.addChild(sprite)
            strips.push({
                sprite,
                id: null,
                time: 0,
                length: 0,
                x: 0,
                y: 0,
                width: 0,
                angle: 0,
                moved: 0,
                live: false,
            })
        }
}

export function prepareEffects() {
    for (const texture of Object.values(art)) renderer.texture.bind(texture)
    for (const texture of Object.values(FX)) if (texture) renderer.texture.bind(texture)
    renderer.texture.bind(marks.slots[0].sprite!.texture)
}

export function addExplosion(
    x: number,
    y: number,
    type: ProjectileKind,
    proj?: Pick<Projectile, 'velocityX' | 'velocityY'> | null,
) {
    const style = theme.fx.explosion[type] ?? theme.fx.explosion.rocket
    const plasma = type === 'plasma',
        bfg = type === 'bfg',
        grenade = type === 'grenade'
    const energy = plasma || bfg
    const r = plasma
        ? PhysicsConstants.PLASMA_SPLASH_RADIUS
        : PhysicsConstants.getSplashRadius(
              grenade ? WeaponId.GRENADE : bfg ? WeaponId.BFG : WeaponId.ROCKET,
          )
    blastProps(x, y, r)
    blastGarland(x, y, r)
    if (!energy) throwScraps(x, y, r, 11)
    for (const root of ragdolls.children as RigRoot[]) blastRagdoll(root.ragdoll, x, y, r)
    const face = hitFace(grid, theme.id, x, y, proj?.velocityX, proj?.velocityY, plasma ? 4 : 8)
    if (face) {
        if (quality.fx.decals) mark(marks, face, grid!, clockNow(), true)
        impactSparks(
            face.x,
            face.y,
            style.fire,
            plasma ? 2 : 4,
            plasma ? 0.65 : 1,
            proj?.velocityX,
            proj?.velocityY,
            energy,
            false,
        )
    }
    const layer = theme.fx.solid && quality.fx.smoke ? 'smoke' : 'glow'
    flash(x, y, style.fire, style.light, 3)
    shakeFrom(x, y, style.radius)
    emit({ x, y, size0: r * 0.85, size1: r * 0.3, color: style.core, alpha: 0.94, life: 4 })
    emit({
        x,
        y,
        layer,
        tex: 'ring',
        size0: r * 0.38,
        size1: ringDiameter(r),
        color: style.fire,
        alpha: 0.49,
        life: plasma ? 9 : bfg ? 20 : 15,
        expansion: 0.52,
    })
    const n = plasma ? 3 : bfg ? 8 : grenade ? 5 : 8
    const offset = rand(0, Math.PI * 2)
    for (let i = 0; i < n; i++) {
        const a = offset + ((i + rand(-0.2, 0.2)) * Math.PI * 2) / n
        const dx = Math.cos(a),
            dy = Math.sin(a)
        emit({
            x: x + dx * r * 0.16,
            y: y + dy * r * 0.16,
            vx: dx * r * 0.055,
            vy: dy * r * 0.055,
            drag: 0.89,
            layer,
            tex: energy ? 'glow' : 'puff',
            size0: r * 0.62,
            size1: r * 0.84,
            color: i % 3 ? style.fire : style.edge,
            alpha: 0.82,
            life: plasma ? 8 : rand(12, 19),
            delay: 1,
        })
        if (!energy && i % 2 === 0)
            emit({
                x: x + dx * r * 0.35,
                y: y + dy * r * 0.35,
                vx: dx * 0.5,
                vy: dy * 0.4 - 0.45,
                tex: 'puff',
                add: false,
                low: true,
                size0: 16,
                size1: 42,
                color: style.smoke,
                alpha: 0.55,
                fadeIn: 0.2,
                delay: 6,
                life: 32,
            })
    }
    const count = Math.ceil(style.sparks * (grenade ? 0.85 : 0.56))
    for (let i = 0; i < count; i++) {
        const a = face
            ? Math.atan2(face.ny, face.nx) + rand(-1.48, 1.48)
            : offset + (i * 2 * Math.PI) / count + rand(-0.12, 0.12)
        const speed = r * rand(0.038, 0.083)
        const chip = !energy && i % 4 === 0
        emit({
            x,
            y,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed,
            gravity: energy ? 0 : 0.13,
            drag: 0.95,
            tex: chip ? 'puff' : 'spark',
            add: !chip,
            size0: plasma ? 3 : chip ? 6 : 8,
            size1: 2,
            stretch: chip ? 0.1 : 0.45,
            color: chip ? theme.fx.debris : i % 2 ? style.core : style.fire,
            delay: 1,
            life: plasma ? 9 : rand(14, 22),
        })
    }
}

export function setMuzzle(id: number, x: number, y: number, aimX = x, aimY = y) {
    const m = muzzles.get(id)
    if (m) {
        m.x = x
        m.y = y
        m.aimX = aimX
        m.aimY = aimY
        m.t = clockNow()
    } else muzzles.set(id, { x, y, aimX, aimY, t: clockNow() })
}

export function addRailShot(shot: RailShot) {
    shot = fromMuzzle(shot)
    rails.push({
        x1: shot.startX,
        y1: shot.startY,
        x2: shot.trace.x,
        y2: shot.trace.y,
        started: null,
        life: Math.max(12, Settings.railTrailTime),
    })
    const dx = shot.trace.x - shot.startX
    const dy = shot.trace.y - shot.startY
    const len = Math.hypot(dx, dy) || 1
    const steps = Math.min(80, Math.floor(len / 17))
    for (let i = 0; i <= steps; i++) {
        const t = i / Math.max(1, steps)
        const a = t * len * 0.35
        emit({
            x: shot.startX + dx * t,
            y: shot.startY + dy * t,
            vx: (-dy / len) * Math.cos(a) * 0.5 + rand(-0.1, 0.1),
            vy: (dx / len) * Math.cos(a) * 0.5 - 0.08,
            drag: 0.95,
            size0: 6,
            size1: 3,
            color: theme.fx.rail.glow,
            alpha: 0.8,
            life: rand(24, 40),
        })
    }
    impactSparks(shot.trace.x, shot.trace.y, theme.fx.rail.glow, 6, 1.2, dx, dy, true)
}

export function holdBeam(player: Player) {
    const shot = shafts.find((held) => held.player === player)
    if (shot) shot.started = null
    else shafts.push({ player, started: null, life: BEAM_LIFE })
}

export function addBulletImpact(x: number, y: number, options: ImpactOptions = {}) {
    const { radius = 2.5, dx, dy } = options
    if (radius >= 2.5) return impactSparks(x, y, theme.fx.impact, 3, radius / 2.5, dx, dy)
    if (++state.pellets <= PELLET_SPARK_BUDGET)
        impactSparks(x, y, theme.fx.impact, state.pellets % 2, 0.68, dx, dy)
}

export function addGauntletSpark(x: number, y: number, options: MeleeOptions = {}) {
    if (hitFace(grid, theme.id, x, y)) impactSparks(x, y, theme.fx.melee, 2, 0.85)
    melee.push({
        x,
        y,
        started: null,
        life: options.maxAge ?? 6,
        followPlayer: options.followPlayer ?? null,
        weaponTipOffset: options.weaponTipOffset ?? 0,
    })
}

export function muzzleFlash(x: number, y: number, angle: number, weaponId: number) {
    const style = theme.fx.muzzle[weaponId] ?? theme.fx.muzzle[1]
    const color = style.color
    const big = weaponId === 2 || weaponId === 4 || weaponId === 8
    emit({ x, y, size0: big ? 22 : 14, size1: big ? 30 : 18, color, alpha: 0.9, life: 5 })
    flash(x, y, color, style, 2, angle)
    emit({ x, y, size0: big ? 8 : 5, size1: 4, color: 0xffffff, alpha: 1, life: 3 })
    burst(big ? 4 : 2, () => {
        const a = angle + rand(-0.35, 0.35)
        const v = rand(2.5, 4.5)
        return {
            x,
            y,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            drag: 0.8,
            tex: 'spark',
            size0: big ? 10 : 6,
            size1: 3,
            stretch: 0.2,
            color,
            life: 5,
        }
    })
}

export function playerHit(x: number, y: number) {
    burst(5, () => {
        const a = rand(0, Math.PI * 2)
        const v = rand(1.2, 2.6)
        return {
            x: x + rand(-4, 4),
            y: y + rand(-8, 4),
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v - 0.6,
            gravity: 0.1,
            drag: 0.93,
            tex: 'spark',
            size0: 5,
            size1: 2,
            stretch: 0.4,
            color: theme.fx.hit,
            life: rand(8, 14),
        }
    })
}

export function playerDeath(x: number, y: number, color: number, powder?: number) {
    color = theme.fx.death ?? color
    throwScraps(x, y, 46, 9)
    if (powder != null) burstPowder(x, y, powder)
    emit({ x, y, size0: 30, size1: 50, color, alpha: 0.8, life: 10 })
    emit({ x, y, tex: 'ring', size0: 10, size1: 60, color, alpha: 0.6, life: 14 })
    burst(14, () => {
        const a = rand(0, Math.PI * 2)
        const v = rand(1.5, 4.5)
        return {
            x,
            y: y + rand(-10, 10),
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v - 1.5,
            gravity: 0.15,
            drag: 0.96,
            tex: 'spark',
            size0: rand(4, 7),
            size1: 2,
            stretch: 0.4,
            color: visualRandom() < 0.5 ? color : theme.fx.hit,
            life: rand(18, 32),
        }
    })
    burst(6, () => ({
        x: x + rand(-6, 6),
        y: y + rand(-12, 12),
        vx: rand(-2, 2),
        vy: rand(-3.5, -1),
        gravity: 0.18,
        drag: 0.98,
        tex: 'puff',
        layer: 'smoke',
        size0: 3,
        size1: 3,
        color: theme.fx.debris,
        alpha: 1,
        life: rand(26, 40),
        spin: rand(-0.3, 0.3),
    }))
    burst(4, () => ({
        x: x + rand(-8, 8),
        y: y + rand(-10, 10),
        vx: rand(-0.3, 0.3),
        vy: rand(-0.4, -0.1),
        drag: 0.98,
        tex: 'puff',
        layer: 'smoke',
        size0: 14,
        size1: 34,
        color: 0x5a6070,
        alpha: 0.7,
        fadeIn: 0.1,
        life: rand(40, 60),
    }))
}

export function playerSpawn(x: number, y: number, color: number) {
    emit({ x, y: y - 20, size0: 14, size1: 8, color, alpha: 0.9, life: 18, stretch: 0 })
    emit({ x, y: y + 22, tex: 'ring', size0: 8, size1: 56, color, alpha: 0.8, life: 18 })
    burst(16, (i) => ({
        x: x + rand(-10, 10),
        y: y + 22,
        vx: 0,
        vy: -rand(1.5, 4),
        drag: 0.95,
        tex: 'spark',
        size0: rand(6, 10),
        size1: 2,
        stretch: 0.3,
        color: i % 3 ? color : 0xffffff,
        life: rand(14, 26),
    }))
}

export function contactDust(
    event: ContactEvent,
    id: number,
    x: number,
    y: number,
    value: number,
    direction?: number,
) {
    if (event === 'plant' && !direction) return
    const f = hitFace(grid, theme.id, x, y, 0, 1, 6)
    if (!f || f.ny !== -1) return
    if (waterSpray(f, event)) return
    if (theme.weather?.snow && !theme.weather.snow.embers)
        return kickSnow(event, x, f.y, value, direction)
    const strength =
        event === 'landing' ? Math.min(1.6, value * 0.55) : event === 'stop' ? 1.1 : 0.85
    const metal = METALS.has(f.material)
    for (let i = 0; i < Math.ceil(strength * 5); i++) {
        const side = direction || (i % 2 ? 1 : -1)
        const streak = metal && i % 2 === 0
        emit({
            low: true,
            x: x + side * 4,
            y: f.y - 2,
            vx: side * rand(0.8, 2.1) * strength,
            vy: -rand(0.75, 1.6) * strength,
            gravity: streak ? 0.13 : 0.035,
            drag: 0.92,
            tex: streak ? 'spark' : 'puff',
            add: streak,
            size0: streak ? 9 : 12,
            size1: streak ? 3 : 22,
            stretch: streak ? 0.55 : 0,
            color: streak || !metal ? tones[f.material] : theme.fx.dust,
            alpha: streak ? 1 : 0.87,
            life: streak ? 13 : 19,
        })
    }
}

export function renderEffects(player: Player, bots: Remote[]) {
    state.players = [player, ...bots.map((bot) => bot.player)]
    state.focus = player && !player.dead ? player : null
    state.pellets = 0
    drawMarks()
    renderProjectiles()
    drawLights()
    if (theme.weather) drawWeather(activeLights())
    beams.clear()
    drawTimed(rails, drawRail)
    drawTimed(shafts, drawShaft)
    drawTimed(melee, drawMelee)
    updateFx()
    renderAimLine(player)
}

function kickSnow(event: ContactEvent, x: number, y: number, value: number, direction?: number) {
    const strength = event === 'landing' ? Math.min(1.6, value * 0.55) : 0.85
    burst(Math.ceil(strength * 6), (i) => {
        const side = direction || (i % 2 ? 1 : -1)
        const clump = i % 3 === 0
        return {
            low: true,
            x: x + side * rand(1, 5),
            y: y - 1,
            vx: side * rand(0.5, 1.7) * strength,
            vy: -rand(0.6, 1.7) * strength,
            gravity: clump ? 0.12 : 0.03,
            drag: 0.93,
            tex: 'puff',
            layer: 'smoke',
            size0: clump ? 4 : 9,
            size1: clump ? 3 : 19,
            color: theme.fx.dust,
            alpha: clump ? 1 : 0.7,
            life: rand(15, 24),
        }
    })
}

function throwScraps(x: number, y: number, reach: number, count: number) {
    const colors = theme.fx.scraps
    if (!colors) return
    burst(count, (i) => {
        const a = rand(-Math.PI, 0)
        const speed = reach * rand(0.03, 0.085)
        return {
            low: true,
            x: x + rand(-6, 6),
            y: y + rand(-6, 6),
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed - 0.5,
            gravity: 0.055,
            drag: 0.945,
            tex: 'spark',
            layer: 'smoke',
            size0: rand(5, 8),
            size1: 5,
            color: colors[i % colors.length],
            spin: rand(-0.24, 0.24),
            delay: 2,
            life: rand(36, 64),
        }
    })
}

function burstPowder(x: number, y: number, color: number) {
    burst(12, () => ({
        x: x + rand(-7, 7),
        y: y + rand(-16, 14),
        vx: rand(-2.6, 2.6),
        vy: rand(-3.8, -0.6),
        gravity: 0.17,
        drag: 0.98,
        tex: 'puff',
        layer: 'smoke',
        size0: rand(8, 14),
        size1: 6,
        color,
        life: rand(26, 42),
    }))
    burst(6, () => ({
        x: x + rand(-10, 10),
        y: y + rand(-14, 14),
        vx: rand(-0.7, 0.7),
        vy: rand(-0.6, 0),
        drag: 0.95,
        tex: 'puff',
        layer: 'smoke',
        size0: 22,
        size1: 46,
        color,
        alpha: 0.8,
        life: rand(24, 38),
    }))
}

function drawMarks() {
    markLayer.visible = quality.fx.decals
    if (!markLayer.visible) return
    const time = clockNow()
    for (const slot of marks.slots) {
        const sprite = slot.sprite!
        const age = time - slot.time
        if (age >= 5500) slot.active = false
        sprite.visible = slot.active
        if (!slot.active) continue
        sprite.position.set(slot.x, slot.y)
        sprite.width = slot.width
        sprite.height = slot.height
        sprite.tint = theme.fx.mark
        sprite.alpha = 0.6 * Math.min(1, (5500 - age) / 1500)
    }
}

function renderProjectiles() {
    let count = 0
    const alpha = Math.min(1, Math.max(0, Physics.getAlpha()))
    const now = clockNow()

    for (const proj of Projectiles.getAll()) {
        if (!proj.active) continue
        const style = theme.fx.projectile[proj.type] ?? theme.fx.projectile.rocket
        const prevX = Number.isFinite(proj.prevX) ? proj.prevX : proj.x
        const prevY = Number.isFinite(proj.prevY) ? proj.prevY : proj.y
        const x = prevX + (proj.x - prevX) * alpha
        const y = prevY + (proj.y - prevY) * alpha
        if (proj.type === 'rocket') nudgeProps(x, y)
        const angle = Math.atan2(proj.velocityY, proj.velocityX)

        const pulse =
            proj.type === 'grenade'
                ? Math.floor(now / 160) % 2
                    ? 1
                    : 0.25
                : 0.85 + Math.sin(now / 60) * 0.15
        const glow = (pools.glow[count] ??= glowSprite())
        glow.visible = true
        glow.x = x
        glow.y = y
        glow.tint = style.glow
        glow.alpha = pulse
        glow.scale.set((style.glowSize * 2.4) / 128)

        const body = (pools.body[count] ??= bodySprite())
        body.visible = true
        count++
        body.texture = art[proj.type] ?? art.rocket
        body.scale.set(1 / getView().density)
        if (style.upright && proj.velocityX < 0) body.scale.y *= -1
        body.x = x
        body.y = y
        body.rotation = proj.type === 'grenade' ? proj.age * 0.25 : angle

        if (style.light) trackLight(proj.id, x, y, style.glow, style.light)
        trail(proj, style, x, y, now)
    }
    for (let i = count; i < pools.body.length && pools.body[i].visible; i++) {
        pools.body[i].visible = pools.glow[i].visible = false
    }
    releaseMissing(strips)
}

function fromMuzzle(shot: RailShot): RailShot {
    const m = nearestMuzzle(shot.startX, shot.startY, MUZZLE_SNAP)
    return m ? { ...shot, startX: m.x, startY: m.y } : shot
}

function nearestMuzzle(x: number, y: number, radius: number) {
    const now = clockNow()
    let best: Muzzle | null = null
    let bestD = radius
    for (const m of muzzles.values()) {
        if (now - m.t > 250) continue
        const d = Math.hypot(x - m.x, y - m.y)
        if (d < bestD) {
            bestD = d
            best = m
        }
    }
    return best
}

function trail(proj: Projectile, style: ProjectileFx, x: number, y: number, now: number) {
    if (!profiles[proj.type]) return
    const slot = acquire(strips, proj.id)
    if (!slot) return
    advance(slot, proj.id, proj.type, x, y, proj.velocityX, proj.velocityY, now)
    const s = slot.sprite
    s.visible = slot.length > 1
    s.position.set(x, y)
    s.rotation = slot.angle
    s.scale.set(slot.length / 64, slot.width / 16)
    s.tint = style.trailColor
    s.alpha = proj.type === 'grenade' ? 0.55 : 0.93
    if (style.trail === 'smoke') smoke(slot, x, y, proj.type === 'rocket')
}

function smoke(slot: Strip, x: number, y: number, rocket: boolean) {
    slot.gap = slot.length ? (slot.gap ?? 0) + slot.moved : 0
    const dx = Math.cos(slot.angle),
        dy = Math.sin(slot.angle)
    while (slot.gap >= SMOKE_SPACING) {
        slot.gap -= SMOKE_SPACING
        const back = slot.gap + 12
        emit({
            low: true,
            x: x - dx * back + rand(-1, 1),
            y: y - dy * back + rand(-1, 1),
            vy: rand(-0.25, -0.1),
            drag: 0.97,
            tex: 'puff',
            add: false,
            size0: rocket ? 7 : 4,
            size1: rocket ? 20 : 11,
            color: 0xaab3c2,
            alpha: rocket ? 0.42 : 0.25,
            fadeIn: 0.05,
            life: rand(26, 38),
        })
    }
}

function shakeFrom(x: number, y: number, radius: number) {
    const p = state.focus
    if (!p) return
    const d = Math.hypot(p.x - x, p.y - y)
    const k = Math.max(0, 1 - d / (radius * 8))
    if (k > 0) shake(k * Math.min(1, radius / 38) * 4)
}

function impactSparks(
    x: number,
    y: number,
    color: number,
    count: number,
    scale: number,
    dx = 0,
    dy = 0,
    energy = false,
    bullet = true,
) {
    const f = hitFace(grid, theme.id, x, y, dx, dy)
    const kind = f?.material
    const metal = !!kind && METALS.has(kind)
    const bright = metal || kind === 'ice' || energy || !f
    const tint = energy || !f ? color : tones[f.material]
    if (f) {
        x = f.x + f.nx
        y = f.y + f.ny
        if (bullet && quality.fx.decals) mark(marks, f, grid!, clockNow(), energy)
        if (energy) flash(x, y, color, energyLight, 1, Math.atan2(-f.ny, -f.nx))
    }
    emit({
        x,
        y,
        size0: 19 * scale,
        size1: 9 * scale,
        color: bright ? tint : color,
        alpha: bright ? 1 : 0.55,
        life: 5,
    })
    if (!bright && count)
        emit({
            x,
            y,
            vx: f!.nx,
            vy: f!.ny - 0.25,
            tex: 'puff',
            add: false,
            size0: 13,
            size1: 26,
            color: tint,
            alpha: 0.78,
            life: 16,
        })
    for (let i = 0; i < count; i++) {
        const a = f ? Math.atan2(f.ny, f.nx) + rand(-1.12, 1.12) : rand(0, Math.PI * 2)
        const v = rand(1.8, metal ? 5 : 3.5) * scale
        const streak = bright || kind === 'wood'
        emit({
            x,
            y,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            gravity: energy ? 0.02 : 0.14,
            drag: 0.93,
            tex: streak ? 'spark' : 'puff',
            add: bright,
            size0: (streak ? 9 : 7) * scale,
            size1: 2,
            stretch: streak ? 0.58 : 0.08,
            color: metal && !energy && i === 0 ? 0xfff5ba : tint,
            life: rand(11, 17),
        })
    }
}

function drawRail(shot: Aged<RailBeam>) {
    const t = shot.age / shot.life
    const alpha = Settings.railProgressiveAlpha ? 1 - t : 1 - t * t
    const k = Math.max(0.25, Settings.railWidth / 8)
    line(shot, 5 * k, theme.fx.rail.glow, alpha * 0.16)
    line(
        shot,
        2.2 * k,
        theme.fx.rail.edge ?? theme.fx.rail.glow,
        alpha * (theme.fx.rail.edge == null ? 0.5 : 0.95),
    )
    line(shot, 0.8 * k, theme.fx.rail.core, alpha)
}

function drawShaft({ player, age, life }: Aged<HeldBeam>, fired: boolean) {
    const tip = muzzles.get(player.id)
    if (!tip || player.dead || player.currentWeapon !== WeaponId.SHAFT) return
    const end = beamEnd(player, tip)
    const shot = { x1: tip.x, y1: tip.y, x2: end.x, y2: end.y }
    const alpha = Math.min(1, (life - age) / BEAM_FADE)
    const dx = shot.x2 - shot.x1
    const dy = shot.y2 - shot.y1
    if (fired) impactSparks(end.x, end.y, theme.fx.shaft.glow, 2, 0.8, dx, dy, true)
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    line(shot, 9, theme.fx.shaft.glow, alpha * 0.2)
    const segments = Math.max(3, Math.floor(len / 14))
    beams.moveTo(shot.x1, shot.y1)
    for (let i = 1; i < segments; i++) {
        const t = i / segments
        const j = rand(-3, 3)
        beams.lineTo(shot.x1 + dx * t + nx * j, shot.y1 + dy * t + ny * j)
    }
    beams.lineTo(shot.x2, shot.y2)
    beams.stroke({ width: 2.4, color: theme.fx.shaft.glow, alpha: alpha * 0.8 })
    line(shot, 1.2, theme.fx.shaft.core, alpha)
}

function beamEnd(shooter: Player, tip: Point) {
    const { aimAngle } = getRenderPosition(shooter)
    const end = Physics.rayTrace(tip.x, tip.y, aimAngle, PhysicsConstants.SHAFT_RANGE)
    let reach = 1
    for (const target of state.players) {
        if (target === shooter || target.dead) continue
        const { x, y } = getRenderPosition(target)
        const hit = Physics.hitscanReach(tip, end, { x, y, crouch: target.crouch })
        reach = Math.min(reach, hit)
    }
    return { x: tip.x + (end.x - tip.x) * reach, y: tip.y + (end.y - tip.y) * reach }
}

function drawMelee(hit: Aged<MeleeSpark>, first: boolean) {
    const c = meleeCenter(hit)
    const alpha = 1 - hit.age / hit.life
    for (let j = 0; j < 6; j++) {
        const a = visualRandom() * Math.PI * 2
        const d = rand(2, 6)
        beams.moveTo(c.x, c.y)
        beams.lineTo(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d)
        beams.stroke({ width: 1.2, color: theme.fx.melee, alpha })
    }
    if (first)
        emit({ x: c.x, y: c.y, size0: 12, size1: 16, color: theme.fx.melee, alpha: 0.7, life: 4 })
}

function meleeCenter(hit: MeleeSpark) {
    const player = hit.followPlayer
    if (!player || player.dead) return hit
    const tip = muzzles.get(player.id)
    if (tip) return tip
    const { x, y, aimAngle } = getRenderPosition(player)
    const offsetY = player.crouch ? CROUCH_Y_OFFSET : 0
    return {
        x: x + Math.cos(aimAngle) * hit.weaponTipOffset,
        y: y + offsetY + Math.sin(aimAngle) * hit.weaponTipOffset,
    }
}

function renderAimLine(player: Player) {
    aimLine.clear()
    const glow = reticle.glow ?? createReticleGlow()
    glow.visible = false
    if (!aimLine.visible || !player || player.dead) return
    if (WEAPONS_WITHOUT_RETICLE.has(player.currentWeapon)) return
    const now = clockNow()
    const dt = reticle.last ? Math.min(50, now - reticle.last) / 16.67 : 1
    reticle.last = now
    const cooldown = player.fireCooldown ?? 0
    if (cooldown > reticle.cooldown + 1) reticle.bloom = 1
    reticle.cooldown = cooldown
    reticle.bloom *= Math.pow(0.82, dt)

    const { x, y, aimAngle } = getRenderPosition(player)
    const originY = player.crouch ? y + CROUCH_Y_OFFSET : y
    const dist = PhysicsConstants.TILE_W * 2.6
    const tip = muzzles.get(player.id)
    const cx = tip ? tip.aimX + Math.cos(aimAngle) * RETICLE_REACH : x + Math.cos(aimAngle) * dist
    const cy = tip
        ? tip.aimY + Math.sin(aimAngle) * RETICLE_REACH
        : originY + Math.sin(aimAngle) * dist
    const color = theme.fx.muzzle[player.currentWeapon]?.color ?? 0xffffff
    const r = RETICLE_RADIUS + reticle.bloom * 2
    const span = 0.5

    for (let i = 0; i < 4; i++) {
        const mid = Math.PI / 4 + (i * Math.PI) / 2
        aimLine
            .arc(cx, cy, r, mid - span, mid + span)
            .stroke({ width: 2, color: 0x05070c, alpha: 0.55 })
        aimLine.arc(cx, cy, r, mid - span, mid + span).stroke({ width: 0.9, color, alpha: 0.95 })
    }
    for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2
        const inner = r + 1
        const outer = r + 2.2
        aimLine
            .moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner)
            .lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer)
            .stroke({ width: 0.8, color, alpha: 0.8 })
    }
    aimLine.circle(cx, cy, 1).fill({ color: 0x05070c, alpha: 0.6 })
    aimLine.circle(cx, cy, 0.55).fill({ color: 0xffffff })

    glow.visible = true
    glow.position.set(cx, cy)
    glow.tint = color
    glow.alpha = 0.3 + reticle.bloom * 0.4
    glow.scale.set((r * 3.5) / 128)
}

function createReticleGlow() {
    const glow = new PIXI.Sprite(FX.glow)
    glow.anchor.set(0.5)
    glow.blendMode = 'add'
    aimLine.parent!.addChildAt(glow, aimLine.parent!.getChildIndex(aimLine))
    reticle.glow = glow
    return glow
}

function line(s: Segment, width: number, color: number, alpha: number) {
    beams.moveTo(s.x1, s.y1)
    beams.lineTo(s.x2, s.y2)
    beams.stroke({ width, color, alpha })
}

function bodySprite() {
    const s = new PIXI.Sprite()
    s.anchor.set(0.5)
    projectiles.addChild(s)
    return s
}

function glowSprite() {
    const s = new PIXI.Sprite(FX.glow)
    s.anchor.set(0.5)
    s.blendMode = 'add'
    projectiles.addChild(s)
    return s
}

function markTexture() {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const c = canvas.getContext('2d')!
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, '#fffffff2')
    g.addColorStop(0.52, '#ffffffbd')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
    return canvasTexture(canvas)
}
