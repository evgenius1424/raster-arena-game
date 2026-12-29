import { blastRagdolls } from './ragdoll'
import { blastProps, nudgeProps } from './props'
import { blastGarland } from './garland'
import { advance, acquire, releaseMissing, profiles, type Strip } from './trails'
import { quality } from './quality'
import { hitFace, ringDiameter, createMarks, clearMarks, mark } from './combat'
import { drawWeather, waterSpray } from './weather'
import { activeLights, flash, drawLights, trackLight } from './lights'
import { hypot } from '../core/math'
import { Settings } from '../core/settings'
import { WeaponId } from '../core/weaponId'
import { Projectiles, type Projectile } from '../game/projectiles'
import { Physics, PhysicsConstants } from '../game/physics'
import { beams, projectiles, renderer, theme, trails } from './app'
import { packAtlas, type Atlas } from './atlas'
import { getRenderPosition, getView, shake } from './camera'
import { now as clockNow, drawTimed, type Timed } from './clock'
import { visualRandom } from './random'
import { FRAMES, burst, emit, prepareFx, rand, updateFx } from './fx'
import { corners, pen } from './quads'
import type { Point, ProjectileFx, ProjectileKind, SolidGrid } from '../themes/types'
import type { Player } from '../game/player'
import type { ContactEvent } from './rig'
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
const SHAFT_WIDTH = 2.4
const RETICLE_SPAN = 0.5
const MARK_MS = 5500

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

type ProjectileAtlas = Atlas<ProjectileKind> & { sizes: Record<ProjectileKind, Size> }

interface Size {
    width: number
    height: number
}

const rails: RailBeam[] = [],
    shafts: HeldBeam[] = [],
    melee: MeleeSpark[] = []
const state = { focus: null as Player | null, players: [] as Player[], pellets: 0 }
const projectileAtlases = new Map<string, ProjectileAtlas>()
const reticle = { shown: true, bloom: 0.5, cooldown: 0.5, last: 0.5 }
const strips = Array.from({ length: 96 }, createStrip)
let art: ProjectileAtlas
const muzzles = new Map<number, Muzzle>()
const spot = { x: 0.5, y: 0.5 }
const shaftLine = { x1: 0.5, y1: 0.5, x2: 0.5, y2: 0.5 }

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
    pie: 0xf0c37a,
    majolica: 0xe9dcc0,
    box: 0xd9ab70,
    marble: 0xe6ded2,
    reef: 0xc3c7b6,
    nacre: 0xd3d4c2,
    timber: 0xa78463,
    branches: 0xb8605a,
    mosaic: 0x6fb0aa,
}
const marks = createMarks()
let grid: SolidGrid | null = null
export function setEffectGrid(map: SolidGrid) {
    grid = map
    clearMarks(marks)
    releaseMissing(strips)
    const { density } = getView()
    const key = `${theme.id}:${density}`
    if (!projectileAtlases.has(key)) projectileAtlases.set(key, packProjectiles(density))
    art = projectileAtlases.get(key)!
    projectiles.setSource(art.source)
}

export function prepareEffects() {
    renderer.texture.bind(art.textures.rocket)
    prepareFx()
}

export function setReticleVisible(visible: boolean) {
    reticle.shown = visible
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
    blastRagdolls(x, y, r)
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
    const len = hypot(dx, dy) || 1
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
    emit({ x, y, size0: 120, size1: 132, color, alpha: 0.5, life: 24, rotation: 0 })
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
    state.players.length = bots.length + 1
    state.players[0] = player
    for (let i = 0; i < bots.length; i++) state.players[i + 1] = bots[i].player
    state.focus = player && !player.dead ? player : null
    state.pellets = 0
    trails.clear()
    projectiles.clear()
    beams.clear()
    drawMarks()
    renderProjectiles()
    drawLights()
    if (theme.weather) drawWeather(activeLights())
    drawTimed(rails, drawRail)
    drawTimed(shafts, drawShaft)
    drawTimed(melee, drawMelee)
    updateFx()
    renderReticle(player)
    trails.upload()
    projectiles.upload()
    beams.upload()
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
    if (!quality.fx.decals) return
    const time = clockNow()
    const color = theme.fx.mark
    pen.anchorX = pen.anchorY = 0
    pen.rotation = 0
    for (let i = 0; i < marks.slots.length; i++) {
        const slot = marks.slots[i]
        if (!slot.active) continue
        const age = time - slot.time
        if (age >= MARK_MS) {
            slot.active = false
            continue
        }
        pen.x = slot.x
        pen.y = slot.y
        pen.width = slot.width
        pen.height = slot.height
        pen.alpha = 0.6 * Math.min(1, (MARK_MS - age) / 1500)
        trails.quad(FRAMES.mark, color, false)
    }
}

function renderProjectiles() {
    const alpha = Math.min(1, Math.max(0, Physics.getAlpha()))
    const now = clockNow()
    const { density } = getView()
    const styles = theme.fx.projectile
    const list = Projectiles.getAll()
    for (let i = 0; i < list.length; i++) {
        const proj = list[i]
        if (!proj.active) continue
        const style = styles[proj.type] ?? styles.rocket
        const prevX = Number.isFinite(proj.prevX) ? proj.prevX : proj.x
        const prevY = Number.isFinite(proj.prevY) ? proj.prevY : proj.y
        const x = (spot.x = prevX + (proj.x - prevX) * alpha)
        const y = (spot.y = prevY + (proj.y - prevY) * alpha)
        const grenade = proj.type === 'grenade'
        if (proj.type === 'rocket') nudgeProps(x, y)

        const blink = Math.floor(now / 160) % 2 ? 1 : 0.25
        pen.x = x
        pen.y = y
        pen.anchorX = pen.anchorY = 0.5
        pen.width = pen.height = style.glowSize * 2.4
        pen.rotation = 0
        pen.alpha = grenade ? blink : 0.85 + Math.sin(now / 60) * 0.15
        trails.quad(FRAMES.glow, style.glow, true)

        const { width, height } = art.sizes[proj.type]
        pen.width = width / density
        pen.height = (style.upright && proj.velocityX < 0 ? -height : height) / density
        pen.rotation = grenade ? proj.age * 0.25 : Math.atan2(proj.velocityY, proj.velocityX)
        pen.alpha = 1
        projectiles.quad(art.frames[proj.type], 0xffffff, false)

        if (style.light) trackLight(proj.id, x, y, style.glow, style.light)
        trail(proj, style, now)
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
        const d = hypot(x - m.x, y - m.y)
        if (d < bestD) {
            bestD = d
            best = m
        }
    }
    return best
}

function trail(proj: Projectile, style: ProjectileFx, now: number) {
    const slot = acquire(strips, proj.id)
    if (!slot) return
    const { x, y } = spot
    advance(slot, proj.id, proj.type, x, y, proj.velocityX, proj.velocityY, now)
    if (slot.length > 1) {
        pen.x = x
        pen.y = y
        pen.anchorX = 1
        pen.anchorY = 0.5
        pen.width = slot.length
        pen.height = slot.width
        pen.rotation = slot.angle
        pen.alpha = proj.type === 'grenade' ? 0.55 : 0.93
        trails.quad(FRAMES.strip, style.trailColor, true)
    }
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
    const d = hypot(p.x - x, p.y - y)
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

function drawRail(shot: RailBeam) {
    const { glow, edge, core } = theme.fx.rail
    const t = shot.age! / shot.life
    const alpha = Settings.railProgressiveAlpha ? 1 - t : 1 - t * t
    const k = Math.max(0.25, Settings.railWidth / 8)
    const glows = edge == null
    line(shot, 5 * k, glow, alpha * 0.16, glows)
    line(shot, 2.2 * k, edge ?? glow, alpha * (glows ? 0.5 : 0.95), glows)
    line(shot, 0.8 * k, core, alpha, glows)
}

function drawShaft({ player, age, life }: HeldBeam, fired: boolean) {
    const tip = muzzles.get(player.id)
    if (!tip || player.dead || player.currentWeapon !== WeaponId.SHAFT) return
    const { glow, core } = theme.fx.shaft
    aimBeam(player, tip)
    const shot = shaftLine
    const alpha = Math.min(1, (life - age!) / BEAM_FADE)
    const glows = theme.fx.rail.edge == null
    const dx = shot.x2 - shot.x1
    const dy = shot.y2 - shot.y1
    if (fired) impactSparks(shot.x2, shot.y2, glow, 2, 0.8, dx, dy, true)
    const len = hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    line(shot, 9, glow, alpha * 0.2, glows)
    const segments = Math.max(3, Math.floor(len / 14))
    const half = SHAFT_WIDTH / 2
    pen.alpha = alpha * 0.8
    let bend = 0
    for (let i = 1; i <= segments; i++) {
        const next = i < segments ? rand(-3, 3) : 0
        const from = (i - 1) / segments
        const to = i / segments
        corners[0] = shot.x1 + dx * from + nx * (bend - half)
        corners[1] = shot.y1 + dy * from + ny * (bend - half)
        corners[2] = shot.x1 + dx * to + nx * (next - half)
        corners[3] = shot.y1 + dy * to + ny * (next - half)
        corners[4] = shot.x1 + dx * to + nx * (next + half)
        corners[5] = shot.y1 + dy * to + ny * (next + half)
        corners[6] = shot.x1 + dx * from + nx * (bend + half)
        corners[7] = shot.y1 + dy * from + ny * (bend + half)
        beams.shape(FRAMES.white, glow, glows)
        bend = next
    }
    line(shot, 1.2, core, alpha, glows)
}

function aimBeam(shooter: Player, tip: Point) {
    const end = Physics.rayTrace(
        tip.x,
        tip.y,
        getRenderPosition(shooter).aimAngle,
        PhysicsConstants.SHAFT_RANGE,
    )
    let reach = 1
    for (let i = 0; i < state.players.length; i++) {
        const target = state.players[i]
        if (target === shooter || target.dead) continue
        const { x, y } = getRenderPosition(target)
        reach = Math.min(reach, Physics.hitscanReach(tip, end, x, y, target.crouch))
    }
    shaftLine.x1 = tip.x
    shaftLine.y1 = tip.y
    shaftLine.x2 = tip.x + (end.x - tip.x) * reach
    shaftLine.y2 = tip.y + (end.y - tip.y) * reach
}

function drawMelee(hit: MeleeSpark, first: boolean) {
    const { x, y } = meleeCenter(hit)
    const color = theme.fx.melee
    pen.x = x
    pen.y = y
    pen.anchorX = 0
    pen.anchorY = 0.5
    pen.height = 1.2
    pen.alpha = 1 - hit.age! / hit.life
    for (let j = 0; j < 6; j++) {
        pen.rotation = visualRandom() * Math.PI * 2
        pen.width = rand(2, 6)
        beams.quad(FRAMES.white, color, theme.fx.rail.edge == null)
    }
    if (first) emit({ x, y, size0: 12, size1: 16, color, alpha: 0.7, life: 4 })
}

function meleeCenter(hit: MeleeSpark) {
    const player = hit.followPlayer
    if (!player || player.dead) return hit
    const tip = muzzles.get(player.id)
    if (tip) return tip
    const { x, y, aimAngle } = getRenderPosition(player)
    const offsetY = player.crouch ? CROUCH_Y_OFFSET : 0
    spot.x = x + Math.cos(aimAngle) * hit.weaponTipOffset
    spot.y = y + offsetY + Math.sin(aimAngle) * hit.weaponTipOffset
    return spot
}

function renderReticle(player: Player) {
    if (!reticle.shown || !player || player.dead) return
    if (WEAPONS_WITHOUT_RETICLE.has(player.currentWeapon)) return
    const now = clockNow()
    const dt = Math.min(50, now - reticle.last) / 16.67
    reticle.last = now
    const cooldown = player.fireCooldown ?? 0
    if (cooldown > reticle.cooldown + 1) reticle.bloom = 1
    reticle.cooldown = cooldown
    reticle.bloom *= Math.pow(0.82, dt)

    const { x, y, aimAngle } = getRenderPosition(player)
    const tip = muzzles.get(player.id)
    const originX = tip ? tip.aimX : x
    const originY = tip ? tip.aimY : player.crouch ? y + CROUCH_Y_OFFSET : y
    const reach = tip ? RETICLE_REACH : PhysicsConstants.TILE_W * 2.6
    const cx = originX + Math.cos(aimAngle) * reach
    const cy = originY + Math.sin(aimAngle) * reach
    const color = theme.fx.muzzle[player.currentWeapon]?.color ?? 0xffffff
    const r = RETICLE_RADIUS + reticle.bloom * 2

    spot.x = pen.x = cx
    spot.y = pen.y = cy
    pen.anchorX = pen.anchorY = 0.5
    pen.width = pen.height = r * 3.5
    pen.rotation = 0
    pen.alpha = 0.3 + reticle.bloom * 0.4
    beams.quad(FRAMES.glow, color, true)

    for (let i = 0; i < 4; i++) {
        const start = Math.PI / 4 + (i * Math.PI) / 2 - RETICLE_SPAN
        arc(r - 1, r + 1, start, RETICLE_SPAN * 2, 5, 0x05070c, 0.55)
        arc(r - 0.45, r + 0.45, start, RETICLE_SPAN * 2, 5, color, 0.95)
    }
    pen.x = cx
    pen.y = cy
    pen.width = 1.2
    pen.height = 0.8
    pen.alpha = 0.8
    pen.anchorY = 0.5
    pen.anchorX = -(r + 1) / pen.width
    for (let i = 0; i < 4; i++) {
        pen.rotation = (i * Math.PI) / 2
        beams.quad(FRAMES.white, color, false)
    }
    arc(0, 1, 0, Math.PI * 2, 16, 0x05070c, 0.6)
    arc(0, 0.55, 0, Math.PI * 2, 12, 0xffffff, 1)
}

function arc(
    inner: number,
    outer: number,
    start: number,
    span: number,
    steps: number,
    color: number,
    alpha: number,
) {
    pen.alpha = alpha
    for (let i = 0; i < steps; i++) {
        const from = start + (span * i) / steps
        const to = start + (span * (i + 1)) / steps
        corners[0] = spot.x + Math.cos(from) * inner
        corners[1] = spot.y + Math.sin(from) * inner
        corners[2] = spot.x + Math.cos(from) * outer
        corners[3] = spot.y + Math.sin(from) * outer
        corners[4] = spot.x + Math.cos(to) * outer
        corners[5] = spot.y + Math.sin(to) * outer
        corners[6] = spot.x + Math.cos(to) * inner
        corners[7] = spot.y + Math.sin(to) * inner
        beams.shape(FRAMES.white, color, false)
    }
}

function line(s: Segment, width: number, color: number, alpha: number, glows: boolean) {
    const dx = s.x2 - s.x1
    const dy = s.y2 - s.y1
    pen.x = s.x1
    pen.y = s.y1
    pen.width = hypot(dx, dy)
    pen.height = width
    pen.anchorX = 0
    pen.anchorY = 0.5
    pen.rotation = Math.atan2(dy, dx)
    pen.alpha = alpha
    beams.quad(FRAMES.white, color, glows)
}

function packProjectiles(density: number): ProjectileAtlas {
    const pictures = {} as Record<ProjectileKind, HTMLCanvasElement | ImageBitmap>
    let widest = 0
    for (const kind of Object.keys(profiles) as ProjectileKind[]) {
        pictures[kind] = theme.projectile(kind, density).canvas
        widest = Math.max(widest, pictures[kind].width)
    }
    return { ...packAtlas(pictures, Math.max(256, widest + 8)), sizes: pictures }
}

function createStrip(): Strip {
    return {
        id: null,
        time: 0,
        length: 0,
        x: 0,
        y: 0,
        width: 0,
        angle: 0,
        moved: 0,
        gap: 0,
        live: false,
    }
}
