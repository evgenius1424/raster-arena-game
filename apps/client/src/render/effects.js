import * as PIXI from 'pixi.js'
import { Settings } from '../core/helpers'
import { Projectiles } from '../game/projectiles'
import { Physics, PhysicsConstants } from '../game/physics'
import { aimLine, beams, projectiles, theme } from './app'
import { getRenderPosition, getView, shake } from './camera'
import { canvasTexture } from './textures'
import { FX, burst, emit, light, rand, updateFx } from './fx'

const CROUCH_Y_OFFSET = 4
const RETICLE_RADIUS = 3
const MUZZLE_MATCH = 30
const MUZZLE_BLEND = 300
const RETICLE_REACH = 64
const PELLET_SPARK_BUDGET = 5
const fx = theme.fx

const state = { rails: [], shafts: [], melee: [], focus: null, pellets: 0 }
const pools = { body: [], glow: [] }
const projectileTextures = new Map()
const reticle = { glow: null, bloom: 0, cooldown: 0, last: 0 }
const trailMarks = new WeakMap()
const muzzles = new Map()
const corrections = new WeakMap()

Projectiles.onExplosion((x, y, type) => addExplosion(x, y, type))

export function addExplosion(x, y, type) {
    const style = fx.explosion[type] ?? fx.explosion.rocket
    const r = style.radius
    const k = Math.sqrt(r / 38)

    light(x, y, r * 7, style.fire, 0.55, 26)
    shakeFrom(x, y, r)
    emit({ x, y, size0: r * 1.6, size1: r * 2.2, color: style.core, alpha: 0.85, life: 7 })
    emit({
        x,
        y,
        tex: 'ring',
        size0: r * 0.6,
        size1: r * 2.8,
        color: style.fire,
        alpha: 0.7,
        life: 14,
    })
    burst(Math.round(6 + r / 6), () => {
        const a = rand(0, Math.PI * 2)
        const v = rand(0.4, 1.8) * k
        return {
            x: x + Math.cos(a) * r * 0.15,
            y: y + Math.sin(a) * r * 0.15,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v - 0.2,
            drag: 0.9,
            tex: 'puff',
            size0: r * rand(0.6, 0.9),
            size1: r * rand(1.1, 1.6),
            color: Math.random() < 0.2 ? style.core : Math.random() < 0.6 ? style.fire : style.edge,
            alpha: 0.65,
            life: rand(14, 26),
            spin: rand(-0.05, 0.05),
        }
    })
    burst(style.sparks, () => {
        const a = rand(0, Math.PI * 2)
        const v = rand(2, 5.5) * k
        return {
            x,
            y,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v - 1,
            gravity: 0.14,
            drag: 0.95,
            tex: 'spark',
            size0: rand(3, 6),
            size1: 2,
            stretch: 0.45,
            color: Math.random() < 0.5 ? style.core : style.fire,
            life: rand(16, 34),
        }
    })
    burst(Math.round(3 + r / 8), () => ({
        x: x + rand(-r, r) * 0.3,
        y: y + rand(-r, r) * 0.3,
        vx: rand(-0.4, 0.4),
        vy: rand(-0.5, -0.15),
        drag: 0.98,
        tex: 'puff',
        add: false,
        size0: r * 0.6,
        size1: r * rand(1.4, 2),
        color: style.smoke,
        alpha: 0.85,
        fadeIn: 0.15,
        delay: rand(3, 8),
        life: rand(50, 80),
        spin: rand(-0.02, 0.02),
    }))
}

export function setMuzzle(id, x, y, ox, oy) {
    const m = muzzles.get(id)
    if (m) {
        m.x = x
        m.y = y
        m.ox = ox
        m.oy = oy
        m.t = performance.now()
    } else muzzles.set(id, { x, y, ox, oy, t: performance.now() })
}

export function addRailShot(shot) {
    shot = fromMuzzle(shot)
    state.rails.push({
        x1: shot.startX,
        y1: shot.startY,
        x2: shot.trace.x,
        y2: shot.trace.y,
        age: 0,
        life: Math.max(12, Settings.railTrailTime),
    })
    const dx = shot.trace.x - shot.startX
    const dy = shot.trace.y - shot.startY
    const len = Math.hypot(dx, dy) || 1
    const steps = Math.min(80, Math.floor(len / 10))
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
            color: fx.rail.glow,
            alpha: 0.8,
            life: rand(24, 40),
        })
    }
    impactSparks(shot.trace.x, shot.trace.y, fx.rail.core, 8, 1.2)
    for (let i = 0; i <= steps; i += 4)
        light(
            shot.startX + (dx * i) / Math.max(1, steps),
            shot.startY + (dy * i) / Math.max(1, steps),
            60,
            fx.rail.glow,
            0.25,
            16,
        )
}

export function addShaftShot(shot) {
    shot = fromMuzzle(shot)
    state.shafts.push({
        x1: shot.startX,
        y1: shot.startY,
        x2: shot.trace.x,
        y2: shot.trace.y,
        age: 0,
        life: 6,
    })
    if (Math.random() < 0.5) impactSparks(shot.trace.x, shot.trace.y, fx.shaft.glow, 2, 0.6)
}

export function addBulletImpact(x, y, options = {}) {
    const radius = options.radius ?? 2.5
    if (radius >= 2.5) return impactSparks(x, y, fx.impact, 3, radius / 2.5)
    state.pellets++
    if (state.pellets > PELLET_SPARK_BUDGET) return
    emit({ x, y, size0: 5, size1: 6, color: fx.impact, alpha: 0.45, life: 4 })
    if (state.pellets % 2) {
        const a = rand(0, Math.PI * 2)
        emit({
            x,
            y,
            vx: Math.cos(a) * 1.5,
            vy: Math.sin(a) * 1.5 - 0.4,
            gravity: 0.12,
            drag: 0.92,
            tex: 'spark',
            size0: 3.5,
            size1: 1.5,
            stretch: 0.4,
            color: fx.impact,
            life: rand(6, 10),
        })
    }
}

export function addGauntletSpark(x, y, options = {}) {
    state.melee.push({
        x,
        y,
        age: 0,
        life: options.maxAge ?? 6,
        followPlayer: options.followPlayer ?? null,
        weaponTipOffset: options.weaponTipOffset ?? 0,
    })
}

export function muzzleFlash(x, y, angle, weaponId) {
    const color = fx.muzzle[weaponId] ?? 0xffd27a
    const big = weaponId === 2 || weaponId === 4 || weaponId === 8
    emit({ x, y, size0: big ? 22 : 14, size1: big ? 30 : 18, color, alpha: 0.9, life: 5 })
    light(x, y, big ? 90 : 60, color, 0.3, 5)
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

export function playerHit(x, y) {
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
            color: fx.hit,
            life: rand(8, 14),
        }
    })
}

export function playerDeath(x, y, color) {
    light(x, y, 140, color, 0.45, 20)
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
            color: Math.random() < 0.5 ? color : fx.hit,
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
        color: fx.debris,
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

export function playerSpawn(x, y, color) {
    light(x, y, 120, color, 0.5, 24)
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

export function dustPuff(x, y, strength, dir) {
    const n = Math.max(1, Math.round(strength * 4))
    burst(n, (i) => {
        const side = dir || (i % 2 ? 1 : -1)
        return {
            low: true,
            x: x + side * rand(1, 4),
            y: y - 1,
            vx: side * rand(0.4, 1.4) * strength,
            vy: -rand(0.1, 0.5) * strength,
            drag: 0.92,
            tex: 'puff',
            layer: 'smoke',
            size0: 4 + strength * 3,
            size1: 10 + strength * 10,
            color: fx.dust,
            alpha: 0.35,
            fadeIn: 0.1,
            life: rand(20, 34),
        }
    })
}

export function renderEffects(player) {
    state.focus = player && !player.dead ? player : null
    state.pellets = 0
    renderProjectiles()
    beams.clear()
    age(state.rails, drawRail)
    age(state.shafts, drawShaft)
    age(state.melee, drawMelee)
    updateFx()
    renderAimLine(player)
}

function renderProjectiles() {
    hide(pools.body)
    hide(pools.glow)
    const alpha = Math.min(1, Math.max(0, Physics.getAlpha()))
    const now = performance.now()

    for (const proj of Projectiles.getAll()) {
        if (!proj.active) continue
        const style = fx.projectile[proj.type] ?? fx.projectile.rocket
        const prevX = Number.isFinite(proj.prevX) ? proj.prevX : proj.x
        const prevY = Number.isFinite(proj.prevY) ? proj.prevY : proj.y
        const fix = projectileCorrection(proj)
        const k = fix
            ? Math.max(0, 1 - Math.hypot(proj.x - fix.x0, proj.y - fix.y0) / MUZZLE_BLEND)
            : 0
        const x = prevX + (proj.x - prevX) * alpha + (fix ? fix.dx * k : 0)
        const y = prevY + (proj.y - prevY) * alpha + (fix ? fix.dy * k : 0)
        const angle = Math.atan2(proj.velocityY, proj.velocityX)

        const pulse =
            proj.type === 'grenade'
                ? Math.floor(now / 160) % 2
                    ? 1
                    : 0.25
                : 0.85 + Math.sin(now / 60) * 0.15
        const glow = take(pools.glow, () => glowSprite())
        glow.x = x
        glow.y = y
        glow.tint = style.glow
        glow.alpha = pulse
        glow.scale.set((style.glowSize * 2.4) / 128)

        const body = take(pools.body, () => bodySprite())
        body.texture = projectileTexture(proj.type)
        body.scale.set(1 / getView().density)
        body.x = x
        body.y = y
        body.rotation = proj.type === 'grenade' ? proj.age * 0.25 : angle

        light(x, y, style.glowSize * 7, style.glow, 0.22, 1.5)
        trail(proj, style, x, y, angle)
    }
}

function fromMuzzle(shot) {
    const m = nearestMuzzle(shot.startX, shot.startY, 6)
    return m ? { ...shot, startX: m.x, startY: m.y } : shot
}

function projectileCorrection(proj) {
    if (corrections.has(proj)) return corrections.get(proj)
    const owner = muzzles.get(proj.ownerId)
    const fresh = owner && performance.now() - owner.t < 250 ? owner : null
    const m =
        fresh && Math.hypot(proj.x - owner.ox, proj.y - owner.oy) < MUZZLE_MATCH
            ? owner
            : nearestMuzzle(proj.x, proj.y, MUZZLE_MATCH)
    const fix = m ? { dx: m.x - proj.x, dy: m.y - proj.y, x0: proj.x, y0: proj.y } : null
    corrections.set(proj, fix)
    return fix
}

function nearestMuzzle(x, y, radius) {
    const now = performance.now()
    let best = null
    let bestD = radius
    for (const m of muzzles.values()) {
        if (now - m.t > 250) continue
        const d = Math.hypot(x - m.ox, y - m.oy)
        if (d < bestD) {
            bestD = d
            best = m
        }
    }
    return best
}

function trail(proj, style, x, y, angle) {
    const dx = Math.cos(angle)
    const dy = Math.sin(angle)
    const bx = x - dx * 8
    const by = y - dy * 8
    if (proj.type === 'rocket') {
        emit({
            low: true,
            x: bx,
            y: by,
            vx: -dx * 1.5,
            vy: -dy * 1.5,
            tex: 'spark',
            size0: 12,
            size1: 5,
            stretch: 0.3,
            color: 0xffd27a,
            life: 4,
        })
        emit({
            low: true,
            x: bx,
            y: by,
            size0: 16,
            size1: 8,
            color: style.trailColor,
            alpha: 0.8,
            life: 6,
        })
    }
    const last = trailMarks.get(proj)
    const spacing = style.trail === 'smoke' ? 5 : 4
    if (last && Math.hypot(x - last.x, y - last.y) < spacing) return
    trailMarks.set(proj, { x, y })
    if (style.trail === 'smoke') {
        const rocket = proj.type === 'rocket'
        emit({
            low: true,
            x: bx + rand(-1, 1),
            y: by + rand(-1, 1),
            vx: rand(-0.15, 0.15),
            vy: rand(-0.3, -0.1),
            drag: 0.97,
            tex: 'puff',
            add: false,
            size0: rocket ? 7 : 4,
            size1: rocket ? 24 : 12,
            color: 0xaab3c2,
            alpha: rocket ? 0.5 : 0.3,
            fadeIn: 0.05,
            life: rand(36, 56),
            spin: rand(-0.03, 0.03),
        })
    } else if (style.trail === 'sparks') {
        const big = proj.type === 'bfg'
        emit({
            low: true,
            x: x + rand(-2, 2),
            y: y + rand(-2, 2),
            vx: rand(-0.4, 0.4),
            vy: rand(-0.4, 0.4),
            drag: 0.92,
            size0: big ? 14 : 7,
            size1: 1,
            color: style.trailColor,
            alpha: 0.9,
            life: big ? 22 : 14,
        })
    }
}

function shakeFrom(x, y, radius) {
    const p = state.focus
    if (!p) return
    const d = Math.hypot(p.x - x, p.y - y)
    const k = Math.max(0, 1 - d / (radius * 8))
    if (k > 0) shake(k * Math.min(1, radius / 38) * 4)
}

function impactSparks(x, y, color, count, scale) {
    emit({ x, y, size0: 10 * scale, size1: 14 * scale, color, alpha: 0.8, life: 5 })
    burst(count, () => {
        const a = rand(0, Math.PI * 2)
        const v = rand(1.2, 3) * scale
        return {
            x,
            y,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v - 0.6,
            gravity: 0.12,
            drag: 0.93,
            tex: 'spark',
            size0: 5 * scale,
            size1: 2,
            stretch: 0.4,
            color,
            life: rand(8, 16),
        }
    })
}

function drawRail(shot) {
    const t = shot.age / shot.life
    const alpha = Settings.railProgressiveAlpha ? 1 - t : 1 - t * t
    const k = Math.max(0.25, Settings.railWidth / 8)
    line(shot, 5 * k, fx.rail.glow, alpha * 0.16)
    line(shot, 2.2 * k, fx.rail.glow, alpha * 0.5)
    line(shot, 0.8 * k, fx.rail.core, alpha)
}

function drawShaft(shot) {
    const alpha = 1 - shot.age / shot.life
    const dx = shot.x2 - shot.x1
    const dy = shot.y2 - shot.y1
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    line(shot, 9, fx.shaft.glow, alpha * 0.2)
    const segments = Math.max(3, Math.floor(len / 14))
    beams.moveTo(shot.x1, shot.y1)
    for (let i = 1; i < segments; i++) {
        const t = i / segments
        const j = rand(-3, 3)
        beams.lineTo(shot.x1 + dx * t + nx * j, shot.y1 + dy * t + ny * j)
    }
    beams.lineTo(shot.x2, shot.y2)
    beams.stroke({ width: 2.4, color: fx.shaft.glow, alpha: alpha * 0.8 })
    line(shot, 1.2, fx.shaft.core, alpha)
}

function drawMelee(hit) {
    const c = meleeCenter(hit)
    const alpha = 1 - hit.age / hit.life
    for (let j = 0; j < 6; j++) {
        const a = Math.random() * Math.PI * 2
        const d = rand(2, 6)
        beams.moveTo(c.x, c.y)
        beams.lineTo(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d)
        beams.stroke({ width: 1.2, color: fx.melee, alpha })
    }
    if (hit.age === 1)
        emit({ x: c.x, y: c.y, size0: 12, size1: 16, color: fx.melee, alpha: 0.7, life: 4 })
}

function meleeCenter(hit) {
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

function renderAimLine(player) {
    aimLine.clear()
    const glow = reticle.glow ?? createReticleGlow()
    glow.visible = false
    if (!player || player.dead || player.currentWeapon === 0) return
    const now = performance.now()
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
    const cx = tip ? tip.x + Math.cos(aimAngle) * RETICLE_REACH : x + Math.cos(aimAngle) * dist
    const cy = tip
        ? tip.y + Math.sin(aimAngle) * RETICLE_REACH
        : originY + Math.sin(aimAngle) * dist
    const color = fx.muzzle[player.currentWeapon] ?? 0xffffff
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
    aimLine.parent.addChildAt(glow, aimLine.parent.getChildIndex(aimLine))
    reticle.glow = glow
    return glow
}

function line(s, width, color, alpha) {
    beams.moveTo(s.x1, s.y1)
    beams.lineTo(s.x2, s.y2)
    beams.stroke({ width, color, alpha })
}

function age(list, drawFn) {
    for (let i = list.length - 1; i >= 0; i--) {
        const item = list[i]
        if (++item.age > item.life) {
            list.splice(i, 1)
            continue
        }
        drawFn(item)
    }
}

function projectileTexture(kind) {
    const density = getView().density
    const key = `${kind}:${density}`
    let tex = projectileTextures.get(key)
    if (!tex) {
        const art = theme.projectile(kind, density)
        tex = canvasTexture(art.canvas)
        projectileTextures.set(key, tex)
    }
    return tex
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

function take(pool, create) {
    for (const s of pool) {
        if (!s.visible) {
            s.visible = true
            return s
        }
    }
    const s = create()
    pool.push(s)
    return s
}

function hide(pool) {
    for (const s of pool) s.visible = false
}
