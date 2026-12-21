import * as PIXI from 'pixi.js'
import { activeTheme as theme } from '../themes/active'
import { getView } from './camera'
import { canvasTexture } from './textures'
import { Physics, PhysicsConstants } from '../game/physics'
import { dustPuff, muzzleFlash, playerDeath, playerHit, playerSpawn, setMuzzle } from './effects'

const BACK_SHADE = 0.38
const WALL_GAP = 1
const MIN_VISIBLE = 8
const GRIP_MARGIN = 2
const RECOIL_KICK = 3
const RECOIL_DECAY = 0.75
const DEATH_FALL_MS = 420
const DEATH_FADE_MS = 1400
const HEAD_TURN = 0.45
const HEAD_TURN_MAX = 0.4
const STRIDE_SINK = 1.15
const SOLE = 1.2
const HIT_TINT = 0xff9a8a
const HIT_FLASH_MS = 90
const LAND_MIN_SPEED = 2
const RUN_DUST_SPEED = 2.5
const CROUCH_HIP = 12.5
const CROUCH_LEAN = 0.5
const WALK_BLEND_RATE = 0.18

const partCache = new Map()
const weaponCache = new Map()

export function createRig(skinId) {
    const root = new PIXI.Container()
    const body = new PIXI.Container()
    root.addChild(body)
    const s = () => new PIXI.Sprite()
    const rig = {
        root,
        body,
        skinId,
        density: 0,
        backArm: { upper: s(), lower: s() },
        frontArm: { upper: s(), lower: s() },
        backLeg: { upper: s(), lower: s() },
        frontLeg: { upper: s(), lower: s() },
        torso: s(),
        head: s(),
        weapon: s(),
        weaponId: -1,
        phase: 0,
        stance: 0,
        air: 0,
        impact: 0,
        lean: 0,
        walk: 0,
        recoil: 0,
        lastCooldown: 0,
        deadSince: 0,
        lastTime: 0,
        baseTint: 0xffffff,
        hitUntil: 0,
        last: null,
        dustPhase: 0,
    }
    body.addChild(
        rig.backArm.upper,
        rig.backArm.lower,
        rig.backLeg.upper,
        rig.backLeg.lower,
        rig.torso,
        rig.frontLeg.upper,
        rig.frontLeg.lower,
        rig.head,
        rig.weapon,
        rig.frontArm.upper,
        rig.frontArm.lower,
    )
    applyParts(rig)
    return rig
}

export function destroyRig(rig) {
    rig.root.destroy({ children: true })
}

export function weaponSprite(weaponId) {
    const art = theme.weapon(weaponId, getView().density)
    const sprite = new PIXI.Sprite(weaponTexture(weaponId, art))
    sprite.anchor.set(0.5)
    sprite.scale.set(1 / art.density)
    return sprite
}

export function updateRig(rig, player, pos) {
    if (rig.density !== getView().density) applyParts(rig)
    const now = performance.now()
    const dt = rig.lastTime ? Math.min(50, now - rig.lastTime) / 16.67 : 1
    rig.lastTime = now

    const sizes = theme.sizes
    const facing = facingOf(pos.aimAngle, player.facingLeft)
    const localAim = clampAngle(facing === 1 ? pos.aimAngle : Math.PI - pos.aimAngle)
    const vx = (player.velocityX ?? 0) * facing
    const vy = player.velocityY ?? 0
    const speed = Math.abs(player.velocityX ?? 0)
    const grounded = player.isOnGround?.() ?? Math.abs(vy) < 0.05

    rig.root.x = pos.x
    rig.root.y = pos.y
    rig.body.scale.x = facing

    react(rig, player, pos, grounded, vy, speed, now)
    rig.body.tint = now < rig.hitUntil ? HIT_TINT : rig.baseTint
    if (player.dead) return updateDead(rig, now)
    rig.deadSince = 0
    rig.body.rotation = 0
    rig.body.y = 0
    rig.root.alpha = 1

    // Keep the gun and world transform on gameplay time. Only the skeleton eases.
    const blend = 1 - Math.exp(-0.34 * dt)
    const stance = (rig.stance += (Number(!!player.crouch) - rig.stance) * blend)
    const air = (rig.air += (Number(!grounded) - rig.air) * blend)
    const stride = sizes.stride * (1 - 0.45 * stance)
    const lift = sizes.stepLift * (1 - 0.5 * stance)
    const targetWalk = grounded ? Math.min(1, speed / 1.2) : 0
    rig.walk += (targetWalk - rig.walk) * (1 - Math.pow(1 - WALK_BLEND_RATE, dt))
    // Reverse the planted foot when backing away while firing.
    if (grounded && speed > 0.05) rig.phase = (rig.phase + (vx * dt) / (4 * stride) + 1) % 1

    const ground = sizes.hipY + sizes.thigh + sizes.shin - SOLE
    const cycle = rig.phase * 4 * Math.PI
    const sink = rig.walk * (STRIDE_SINK + 0.8 * Math.sin(cycle))
    const breath =
        (1 - rig.walk) * (1 - air) * 0.34 * Math.sin(now * 0.0034 + String(rig.skinId).length)
    const hip = { x: 0, y: lerp(sizes.hipY + sink + breath + rig.impact, CROUCH_HIP, stance) }
    rig.impact *= Math.exp(-0.24 * dt)
    const targetLean = lerp(
        clamp(vx * 0.06, -0.18, 0.22) * rig.walk - air * 0.06,
        CROUCH_LEAN,
        stance,
    )
    const lean = (rig.lean += (targetLean - rig.lean) * blend)

    const feet = legTargets(rig, stance, vy, ground, stride, lift)
    const half = sizes.hipSpread / 2
    placeLimb(rig.backLeg, { x: hip.x - half, y: hip.y }, feet.back, sizes.thigh, sizes.shin, 1)
    placeLimb(rig.frontLeg, { x: hip.x + half, y: hip.y }, feet.front, sizes.thigh, sizes.shin, 1)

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
    rig.head.rotation = lean * 0.4 + clamp(localAim * HEAD_TURN, -HEAD_TURN_MAX, HEAD_TURN_MAX)

    const cooldown = player.fireCooldown ?? 0
    const fired = cooldown > rig.lastCooldown + 1
    if (fired) rig.recoil = RECOIL_KICK
    rig.lastCooldown = cooldown
    rig.recoil *= Math.pow(RECOIL_DECAY, dt)

    const art = setWeapon(rig, player.currentWeapon)
    const grip = player.crouch
        ? PhysicsConstants.WEAPON_PIVOT.crouch
        : PhysicsConstants.WEAPON_PIVOT.stand
    const barrel = PhysicsConstants.getBarrelLength(player.currentWeapon)
    const room = wallRoom(pos, facing, grip, localAim, barrel)
    const reach = barrel - rig.recoil
    const cut = clamp(reach - room, 0, Math.max(0, reach - MIN_VISIBLE))
    const dir = { x: Math.cos(localAim), y: Math.sin(localAim) }
    const tip = { x: grip.x + dir.x * reach, y: grip.y + dir.y * reach }
    cropWeapon(rig, art, cut)
    rig.weapon.position.set(tip.x, tip.y)
    rig.weapon.rotation = localAim
    rig.weapon.visible = true
    const end = { x: tip.x - dir.x * cut, y: tip.y - dir.y * cut }
    const tipX = pos.x + end.x * facing
    const tipY = pos.y + end.y
    const aimX = pos.x + (grip.x + dir.x * barrel) * facing
    const aimY = pos.y + grip.y + dir.y * barrel
    setMuzzle(player.id, tipX, tipY, aimX, aimY)
    if (fired) muzzleFlash(tipX, tipY, pos.aimAngle, player.currentWeapon)

    const rear = socket(tip, localAim, art.rearGrip, art.muzzle)
    const front = art.frontGrip
        ? keepVisible(socket(tip, localAim, art.frontGrip, art.muzzle), rear, end, dir)
        : rear
    const spread = sizes.shoulderSpread / 2
    placeLimb(
        rig.backArm,
        { x: shoulder.x - spread, y: shoulder.y + 1 },
        front,
        sizes.upperArm,
        sizes.foreArm,
        -1,
    )
    placeLimb(
        rig.frontArm,
        { x: shoulder.x + spread, y: shoulder.y + 1 },
        rear,
        sizes.upperArm,
        sizes.foreArm,
        -1,
    )
}

function react(rig, player, pos, grounded, vy, speed, now) {
    const feet = pos.y + theme.sizes.hipY + theme.sizes.thigh + theme.sizes.shin
    const state = {
        health: player.health ?? 0,
        dead: !!player.dead,
        grounded,
        vy,
        spawn: player.spawnProtection ?? 0,
    }
    const last = rig.last
    rig.last = state
    if (!last) return
    if (state.dead && !last.dead) playerDeath(pos.x, pos.y, skinTint(rig))
    if (state.dead) return
    if (state.spawn > last.spawn + 1 || (last.dead && !state.dead))
        playerSpawn(pos.x, pos.y, skinTint(rig))
    if (state.health < last.health && !last.dead) {
        rig.hitUntil = now + HIT_FLASH_MS
        playerHit(pos.x, pos.y)
    }
    if (grounded && !last.grounded && last.vy > LAND_MIN_SPEED && !last.dead) {
        rig.impact = Math.min(3, last.vy * 0.45)
        dustPuff(pos.x, feet, Math.min(1.5, last.vy / 5), 0)
    }
    if (!grounded && last.grounded && vy < 0) dustPuff(pos.x, feet, 0.5, 0)
    if (grounded && speed > RUN_DUST_SPEED) {
        const step = Math.floor(rig.phase * 2)
        if (step !== rig.dustPhase) {
            rig.dustPhase = step
            dustPuff(
                pos.x - Math.sign(player.velocityX) * 4,
                feet,
                0.35,
                -Math.sign(player.velocityX),
            )
        }
    }
}

function skinTint(rig) {
    return parseInt(theme.skinColor(rig.skinId).slice(1), 16)
}

function legTargets(rig, stance, vy, ground, stride, lift) {
    // The leading knee opens gradually through the apex.
    const fall = clamp(0.5 + vy / 6, 0, 1)
    function foot(phase, restX, airX, height) {
        const target = gaitFoot(phase, stride, lift, ground)
        target.x = lerp(lerp(restX, target.x, rig.walk), airX, rig.air)
        target.y = lerp(lerp(ground, target.y, rig.walk), ground - height, rig.air)
        return target
    }
    return {
        front: foot(rig.phase, lerp(3.5, 7, stance), 5 - fall, 8 - 5 * fall),
        back: foot((rig.phase + 0.5) % 1, lerp(-3.5, -6, stance), -4, 3 - 2 * fall),
    }
}

function gaitFoot(p, stride, lift, ground) {
    if (p < 0.5) return { x: stride * (1 - 4 * p), y: ground }
    const t = (p - 0.5) * 2
    const ease = t * t * (3 - 2 * t)
    return { x: -stride + 2 * stride * ease, y: ground - lift * Math.sin(Math.PI * t) }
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

function placeLimb(limb, origin, target, a, b, bendSign) {
    const dx = target.x - origin.x
    const dy = target.y - origin.y
    const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.01, a + b - 0.01)
    const base = Math.atan2(dy, dx)
    const offset = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1))
    const upperAngle = base - bendSign * offset
    const elbow = { x: origin.x + Math.cos(upperAngle) * a, y: origin.y + Math.sin(upperAngle) * a }
    const lowerAngle = Math.atan2(target.y - elbow.y, target.x - elbow.x)
    limb.upper.position.set(origin.x, origin.y)
    limb.upper.rotation = upperAngle - Math.PI / 2
    limb.lower.position.set(elbow.x, elbow.y)
    limb.lower.rotation = lowerAngle - Math.PI / 2
}

function facingOf(aim, facingLeft) {
    const c = Math.cos(aim)
    if (Math.abs(c) < 1e-3) return facingLeft ? -1 : 1
    return c < 0 ? -1 : 1
}

function wallRoom(pos, facing, grip, aim, barrel) {
    const world = facing === 1 ? aim : Math.PI - aim
    const hit = Physics.rayTrace(pos.x + grip.x * facing, pos.y + grip.y, world, barrel + WALL_GAP)
    return hit.hitWall ? Math.max(0, hit.distance - WALL_GAP) : Infinity
}

function keepVisible(point, rear, end, dir) {
    const along = (point.x - end.x) * dir.x + (point.y - end.y) * dir.y
    if (along <= -GRIP_MARGIN) return point
    const shift = along + GRIP_MARGIN
    const fixed = { x: point.x - dir.x * shift, y: point.y - dir.y * shift }
    const back = (fixed.x - rear.x) * dir.x + (fixed.y - rear.y) * dir.y
    return back > 0 ? fixed : rear
}

function cropWeapon(rig, art, cut) {
    const step = Math.round(cut * 2) / 2
    const id = `${rig.weaponId}:${art.density}`
    if (rig.weaponCut === step && rig.weaponCutId === id) return
    rig.weaponCut = step
    rig.weaponCutId = id
    const key = `${rig.weaponId}:${art.density}:${step}`
    let tex = weaponCache.get(key)
    if (!tex) {
        const base = weaponTexture(rig.weaponId, art)
        const width =
            step > 0
                ? Math.max(1, Math.round((art.muzzle.x - step) * art.density))
                : art.canvas.width
        tex = new PIXI.Texture({
            source: base.source,
            frame: new PIXI.Rectangle(0, 0, width, art.canvas.height),
        })
        weaponCache.set(key, tex)
    }
    rig.weapon.texture = tex
    rig.weapon.anchor.set(
        (art.muzzle.x * art.density) / tex.frame.width,
        (art.muzzle.y * art.density) / tex.frame.height,
    )
}

function socket(pivot, angle, point, origin) {
    const lx = point.x - origin.x
    const ly = point.y - origin.y
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    return { x: pivot.x + lx * c - ly * s, y: pivot.y + lx * s + ly * c }
}

function setWeapon(rig, weaponId) {
    const art = theme.weapon(weaponId, rig.density)
    if (rig.weaponId !== weaponId) {
        rig.weaponId = weaponId
        rig.weapon.texture = weaponTexture(weaponId, art)
        anchor(rig.weapon, { ...art, pivot: art.muzzle })
    }
    return art
}

function weaponTexture(weaponId, art) {
    const key = `${weaponId}:${art.density}`
    let tex = weaponCache.get(key)
    if (!tex) {
        tex = canvasTexture(art.canvas)
        weaponCache.set(key, tex)
    }
    return tex
}

function applyParts(rig) {
    rig.density = getView().density
    const front = getParts(rig.skinId, rig.density, 0)
    const back = getParts(rig.skinId, rig.density, BACK_SHADE)
    setPart(rig.torso, front.torso)
    setPart(rig.head, front.head)
    setPart(rig.frontArm.upper, front.upperArm)
    setPart(rig.frontArm.lower, front.foreArm)
    setPart(rig.frontLeg.upper, front.thigh)
    setPart(rig.frontLeg.lower, front.shin)
    setPart(rig.backArm.upper, back.upperArm)
    setPart(rig.backArm.lower, back.foreArm)
    setPart(rig.backLeg.upper, back.thigh)
    setPart(rig.backLeg.lower, back.shin)
    rig.weaponId = -1
}

function getParts(skinId, density, shade) {
    const key = `${skinId}:${density}:${shade}`
    let parts = partCache.get(key)
    if (parts) return parts
    const art = theme.character(theme.skinColor(skinId), shade, density)
    parts = {}
    for (const [name, part] of Object.entries(art))
        parts[name] = { art: part, texture: canvasTexture(part.canvas) }
    partCache.set(key, parts)
    return parts
}

function setPart(sprite, part) {
    sprite.texture = part.texture
    anchor(sprite, part.art)
}

function anchor(sprite, art) {
    sprite.anchor.set(
        (art.pivot.x * art.density) / art.canvas.width,
        (art.pivot.y * art.density) / art.canvas.height,
    )
    sprite.scale.set(1 / art.density)
}

function lerp(a, b, t) {
    return a + (b - a) * t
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
