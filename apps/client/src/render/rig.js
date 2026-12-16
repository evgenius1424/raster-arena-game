import * as PIXI from 'pixi.js'
import { mix, hex } from '@game/sprites'
import { activeTheme as theme } from '../themes/active'
import { bufferToTexture } from './textures'

const BACK_SHADE = 0.35
const WEAPON_DROP = 6
const RECOIL_KICK = 3
const RECOIL_DECAY = 0.75
const RUN_PHASE_SPEED = 0.42
const STRIDE = 6
const STEP_LIFT = 4
const DEATH_FALL_MS = 420
const DEATH_FADE_MS = 1400
const HEAD_TURN = 0.45
const HEAD_TURN_MAX = 0.4

const partCache = new Map()
const weaponCache = new Map()

export function createRig(skinId) {
    const parts = getParts(skinId)
    const root = new PIXI.Container()
    const body = new PIXI.Container()
    root.addChild(body)

    const backArm = limb(parts.upperArm, parts.foreArm, true)
    const backLeg = limb(parts.thigh, parts.shin, true)
    const frontLeg = limb(parts.thigh, parts.shin, false)
    const frontArm = limb(parts.upperArm, parts.foreArm, false)
    const torso = sprite(parts.torso)
    const head = sprite(parts.head)
    const weapon = new PIXI.Sprite()

    body.addChild(
        backArm.upper,
        backArm.lower,
        backLeg.upper,
        backLeg.lower,
        torso,
        frontLeg.upper,
        frontLeg.lower,
        head,
        weapon,
        frontArm.upper,
        frontArm.lower,
    )

    return {
        root,
        body,
        skinId,
        backArm,
        frontArm,
        backLeg,
        frontLeg,
        torso,
        head,
        weapon,
        weaponId: -1,
        phase: 0,
        recoil: 0,
        lastCooldown: 0,
        deadSince: 0,
        lastTime: 0,
    }
}

export function destroyRig(rig) {
    rig.root.destroy({ children: true })
}

export function updateRig(rig, player, pos) {
    const now = performance.now()
    const dt = rig.lastTime ? Math.min(50, now - rig.lastTime) / 16.67 : 1
    rig.lastTime = now

    const facing = player.facingLeft ? -1 : 1
    const localAim = clampAngle(facing === 1 ? pos.aimAngle : Math.PI - pos.aimAngle)
    const vx = (player.velocityX ?? 0) * facing
    const vy = player.velocityY ?? 0
    const grounded = player.isOnGround?.() ?? Math.abs(vy) < 0.05
    const sizes = theme.sizes

    rig.root.x = Math.round(pos.x)
    rig.root.y = Math.round(pos.y)
    rig.body.scale.x = facing

    if (player.dead) return updateDead(rig, now)
    rig.deadSince = 0
    rig.body.rotation = 0
    rig.body.y = 0
    rig.root.alpha = player.spawnProtection > 0 && Math.floor(now / 90) % 2 === 0 ? 0.45 : 1

    const running = grounded && Math.abs(player.velocityX ?? 0) > 0.25
    if (running) rig.phase += Math.abs(player.velocityX) * RUN_PHASE_SPEED * dt
    else rig.phase += (Math.round(rig.phase / Math.PI) * Math.PI - rig.phase) * 0.2 * dt

    const crouch = !!player.crouch
    const bob = running ? -Math.abs(Math.sin(rig.phase)) * 1.5 : 0
    const hip = { x: 0, y: (crouch ? sizes.crouchHipY : sizes.hipY) + bob }
    const lean = crouch ? 0.35 : clamp(vx * 0.07, -0.2, 0.25) + (grounded ? 0 : -0.05)

    const groundY = sizes.hipY + sizes.thigh + sizes.shin
    const feet = legTargets(rig.phase, running, grounded, crouch, vy, groundY)
    placeLimb(rig.backLeg, hip, feet.back, sizes.thigh, sizes.shin, 1)
    placeLimb(rig.frontLeg, hip, feet.front, sizes.thigh, sizes.shin, 1)

    const shoulder = {
        x: hip.x + Math.sin(lean) * sizes.torso,
        y: hip.y - Math.cos(lean) * sizes.torso,
    }
    rig.torso.position.set(hip.x, hip.y)
    rig.torso.rotation = lean
    const neck = {
        x: shoulder.x + Math.sin(lean) * sizes.neck,
        y: shoulder.y - Math.cos(lean) * sizes.neck,
    }
    rig.head.position.set(neck.x, neck.y)
    rig.head.rotation = lean * 0.5 + clamp(localAim * HEAD_TURN, -HEAD_TURN_MAX, HEAD_TURN_MAX)

    const cooldown = player.fireCooldown ?? 0
    if (cooldown > rig.lastCooldown + 1) rig.recoil = RECOIL_KICK
    rig.lastCooldown = cooldown
    rig.recoil *= Math.pow(RECOIL_DECAY, dt)

    const art = setWeapon(rig, player.currentWeapon)
    const pivot = {
        x: shoulder.x + 1 - Math.cos(localAim) * rig.recoil,
        y: shoulder.y + WEAPON_DROP - Math.sin(localAim) * rig.recoil,
    }
    rig.weapon.position.set(pivot.x, pivot.y)
    rig.weapon.rotation = localAim
    rig.weapon.visible = true

    const rear = socket(pivot, localAim, art.rearGrip, art.pivot)
    const front = art.frontGrip ? socket(pivot, localAim, art.frontGrip, art.pivot) : rear
    const backShoulder = { x: shoulder.x - 2, y: shoulder.y + 1 }
    const frontShoulder = { x: shoulder.x + 1, y: shoulder.y + 1 }
    placeLimb(rig.backArm, backShoulder, front, sizes.upperArm, sizes.foreArm, -1)
    placeLimb(rig.frontArm, frontShoulder, rear, sizes.upperArm, sizes.foreArm, -1)
}

function updateDead(rig, now) {
    if (!rig.deadSince) rig.deadSince = now
    const t = now - rig.deadSince
    const k = Math.min(1, t / DEATH_FALL_MS)
    const ease = 1 - (1 - k) * (1 - k)
    rig.body.rotation = -ease * 1.45
    rig.body.y = ease * 14
    rig.weapon.visible = false
    rig.root.alpha = t > DEATH_FADE_MS ? Math.max(0, 1 - (t - DEATH_FADE_MS) / 600) : 1
}

function legTargets(phase, running, grounded, crouch, vy, groundY) {
    if (!grounded) {
        if (vy < 0) return { front: { x: 4, y: groundY - 7 }, back: { x: -3, y: groundY - 3 } }
        return { front: { x: 3, y: groundY - 2 }, back: { x: -3, y: groundY - 1 } }
    }
    if (crouch) return { front: { x: 7, y: groundY }, back: { x: -1, y: groundY } }
    if (!running) return { front: { x: 3, y: groundY }, back: { x: -3, y: groundY } }
    const step = (p) => ({
        x: Math.sin(p) * STRIDE,
        y: groundY - Math.max(0, Math.cos(p)) * STEP_LIFT,
    })
    return { front: step(phase), back: step(phase + Math.PI) }
}

function placeLimb(limbParts, origin, target, a, b, bendSign) {
    const dx = target.x - origin.x
    const dy = target.y - origin.y
    const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.01, a + b - 0.01)
    const base = Math.atan2(dy, dx)
    const offset = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1))
    const upperAngle = base - bendSign * offset
    const elbow = { x: origin.x + Math.cos(upperAngle) * a, y: origin.y + Math.sin(upperAngle) * a }
    const lowerAngle = Math.atan2(target.y - elbow.y, target.x - elbow.x)
    limbParts.upper.position.set(origin.x, origin.y)
    limbParts.upper.rotation = upperAngle - Math.PI / 2
    limbParts.lower.position.set(elbow.x, elbow.y)
    limbParts.lower.rotation = lowerAngle - Math.PI / 2
}

function socket(pivot, angle, point, origin) {
    const lx = point.x - origin.x
    const ly = point.y - origin.y
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    return { x: pivot.x + lx * c - ly * s, y: pivot.y + lx * s + ly * c }
}

function setWeapon(rig, weaponId) {
    const art = theme.weapon(weaponId)
    if (rig.weaponId !== weaponId) {
        rig.weaponId = weaponId
        rig.weapon.texture = weaponTexture(weaponId, art)
        rig.weapon.anchor.set(art.pivot.x / art.buffer.width, art.pivot.y / art.buffer.height)
    }
    return art
}

function weaponTexture(weaponId, art) {
    let tex = weaponCache.get(weaponId)
    if (!tex) {
        tex = bufferToTexture(art.buffer)
        weaponCache.set(weaponId, tex)
    }
    return tex
}

export function getWeaponTexture(weaponId) {
    return weaponTexture(weaponId, theme.weapon(weaponId))
}

function getParts(skinId) {
    let parts = partCache.get(skinId)
    if (parts) return parts
    const art = theme.character(theme.skinColor(skinId))
    parts = {}
    for (const [name, part] of Object.entries(art)) {
        parts[name] = { front: toPart(part, null), back: toPart(part, BACK_SHADE) }
    }
    partCache.set(skinId, parts)
    return parts
}

function toPart(part, shade) {
    let buffer = part.buffer
    if (shade) {
        buffer = new buffer.constructor(part.buffer.width, part.buffer.height)
        buffer.data.set(part.buffer.data)
        const ink = hex('#05060a')
        buffer.forEach((x, y, c) => (c >>> 24 ? mix(c, ink, shade) : c))
    }
    return {
        texture: bufferToTexture(buffer),
        anchor: { x: part.pivot.x / buffer.width, y: part.pivot.y / buffer.height },
    }
}

function sprite(part) {
    const s = new PIXI.Sprite(part.front.texture)
    s.anchor.set(part.front.anchor.x, part.front.anchor.y)
    return s
}

function limb(upperPart, lowerPart, back) {
    const make = (p) => {
        const v = back ? p.back : p.front
        const s = new PIXI.Sprite(v.texture)
        s.anchor.set(v.anchor.x, v.anchor.y)
        return s
    }
    return { upper: make(upperPart), lower: make(lowerPart) }
}

function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v
}

function clampAngle(a) {
    let v = a
    while (v > Math.PI) v -= Math.PI * 2
    while (v < -Math.PI) v += Math.PI * 2
    return v
}
