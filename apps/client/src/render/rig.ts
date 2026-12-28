import {
    createRagdoll,
    startRagdoll,
    advanceRagdoll,
    type Ragdoll,
    type RagdollPoint,
} from './ragdoll'
import { quality } from './quality'
import { nudgeProps } from './props'
import { reflectPlayer } from './weather'
import { registerRim } from './lights'
import {
    flinch,
    hitDirection,
    hitWeapon,
    bootAngle,
    createMotion,
    updateMotion,
    updateWeapon,
    muzzle,
    type Motion,
} from './motion'
import { findSurface } from './surface'
import { ANKLE_HEIGHT } from '../themes/looks'
import { activeTheme as theme } from '../themes/active'
import { getView, type RenderPosition } from './camera'
import { now as clockNow } from './clock'
import { packAtlas, type Atlas, type Frame } from './atlas'
import { gearFor } from './gear'
import {
    createPart,
    createPose,
    createRim,
    dressPart,
    drawPart,
    drawRim,
    movePart,
    usePose,
    type Part,
    type Pose,
    type Rim,
} from './parts'
import type { Quads } from './quads'
import { Physics, PhysicsConstants } from '../game/physics'
import { muzzleFlash, playerDeath, playerHit, playerSpawn, setMuzzle } from './effects'
import type { CharacterArt, Point, SolidGrid, ThemePack, WeaponArt } from '../themes/types'
import type { Run } from '../themes/grid'
import type { Player } from '../game/player'

const BACK_SHADE = 0.38
const BACK_PARTS = ['upperArm', 'foreArm', 'thigh', 'shin', 'boot'] as const
const LOOKS_WIDTH = 512
const WALL_GAP = 1
const GRIP_MARGIN = 2
const DEATH_FALL_MS = 420
const DEATH_FADE_MS = 1400
const CAPE_SWAY = 0.7
const HEAD_TURN = 0.45
const HEAD_TURN_MAX = 0.4
const SOLE = 1.2
const HIT_TINT = 0xff9a8a
const HIT_FLASH_MS = 90
const RUN_DUST_SPEED = 2.5

export type ContactEvent = 'landing' | 'stop' | 'plant'

export type ContactListener = (
    event: ContactEvent,
    playerId: number,
    x: number,
    y: number,
    value: number,
    direction?: number,
) => void

export interface Rig {
    pose: Pose
    ragdoll: Ragdoll
    looks: Looks | null
    behind: Part[]
    ahead: Part[]
    skinId: string
    look: number
    density: number
    backArm: Limb
    frontArm: Limb
    backLeg: Limb
    frontLeg: Limb
    frontBoot: Part
    backBoot: Part
    rim: Rim
    torso: Part
    head: Part
    hair: Part
    hairTip: Part
    gear: Part
    hooks: Hooks
    weapon: Part
    weaponFrame: Frame
    weaponId: number
    art: WeaponArt | null
    barrel: number
    weaponCut?: number
    rear: Grip
    front: Grip
    motion: Motion
    phase: number
    stance: number
    impact: number
    walk: number
    lastTime: number
    last: RigState | null
    next: RigState
    coatColor: number
    hitUntil: number
    hitAt: number
    hitDirection: number
    damage: number
    killerWeapon?: number
    vx: number
    vy: number
    runDir: number
    pendingKick: boolean
    surface?: Run | null
    unseen: boolean
    deadSince: number | null
    deathGrid?: SolidGrid
    deathTheme?: ThemePack
    settled: boolean
    settledY: number
    fall: number
    floor: number
}

interface RigState {
    health: number
    vx: number
    vy: number
    dead: boolean
    spawn: number
    grounded: boolean
}

interface Limb {
    upper: Part
    lower: Part
    stretch: number
}

interface Grip extends Point {
    dx: number
    dy: number
}

interface Hooks {
    gear: Point | null
    hair: Point | null
    hairTip: Point | null
}

type FrontPart = `front.${keyof CharacterArt}`
type BackPart = `back.${(typeof BACK_PARTS)[number]}`

interface Looks extends Atlas<FrontPart | BackPart> {
    front: CharacterArt
    back: CharacterArt
}

let grid: SolidGrid | undefined
let contactListener: ContactListener | undefined
const origin = { x: 0.5, y: 0.5 }
const target = { x: 0.5, y: 0.5 }
const rear = { x: 0.5, y: 0.5 }
const front = { x: 0.5, y: 0.5 }

export function setRigGrid(map: SolidGrid) {
    grid = map
}
export function onRigContact(listener: ContactListener) {
    contactListener = listener
}

const looksCache = new Map<string, Looks>()

export function createRig(skinId: string, look = 0) {
    const limb = () => ({ upper: createPart(), lower: createPart(), stretch: 1 })
    const rig: Rig = {
        pose: createPose(),
        ragdoll: createRagdoll(),
        looks: null,
        behind: [],
        ahead: [],
        skinId,
        look,
        density: 0,
        backArm: limb(),
        frontArm: limb(),
        backLeg: limb(),
        frontLeg: limb(),
        frontBoot: createPart(),
        backBoot: createPart(),
        rim: createRim(),
        torso: createPart(),
        head: createPart(),
        hair: createPart(),
        hairTip: createPart(),
        weapon: createPart(),
        weaponFrame: { left: 0.5, top: 0.5, right: 0.5, bottom: 0.5 },
        weaponId: -1,
        art: null,
        barrel: 0,
        phase: 0,
        stance: 0,
        impact: 0,
        walk: 0,
        motion: createMotion(),
        gear: createPart(),
        hooks: { gear: null, hair: null, hairTip: null },
        rear: { x: 0, y: 0, dx: 0, dy: 0 },
        front: { x: 0, y: 0, dx: 0, dy: 0 },
        deadSince: null,
        lastTime: 0,
        coatColor: 0,
        hitUntil: 0,
        hitAt: -Infinity,
        hitDirection: 0,
        damage: 0,
        vx: 0,
        vy: 0,
        last: null,
        next: createState(),
        runDir: 0,
        pendingKick: false,
        unseen: false,
        settled: false,
        settledY: 0,
        fall: 0,
        floor: Infinity,
    }
    rig.behind.push(
        rig.backArm.upper,
        rig.backArm.lower,
        rig.backLeg.upper,
        rig.backLeg.lower,
        rig.backBoot,
        rig.gear,
        rig.torso,
        rig.frontLeg.upper,
        rig.frontLeg.lower,
        rig.frontBoot,
        rig.hairTip,
        rig.hair,
        rig.head,
    )
    rig.ahead.push(rig.frontArm.upper, rig.frontArm.lower)
    applyParts(rig)
    return rig
}

export function drawRig(rig: Rig, layer: Quads) {
    const { pose, looks, behind, ahead, weapon } = rig
    if (pose.alpha <= 0) return
    const { tint } = pose
    usePose(pose)
    layer.use(looks!.source)
    for (let i = 0; i < behind.length; i++) drawPart(layer, behind[i], tint)
    drawRim(layer, rig.rim, pose)
    if (weapon.shown) {
        layer.use(gearFor(rig.density).source)
        drawPart(layer, weapon, tint)
    }
    layer.use(looks!.source)
    for (let i = 0; i < ahead.length; i++) drawPart(layer, ahead[i], tint)
}

export function updateRig(rig: Rig, player: Player, pos: RenderPosition) {
    if (rig.density !== getView().density) applyParts(rig)
    const now = clockNow()
    const dt = rig.lastTime ? Math.min(50, now - rig.lastTime) / 16.67 : 1
    const gap = now - rig.lastTime
    rig.lastTime = now

    rig.rim.alpha = 0
    if (!player.dead || !rig.last) movePart(rig.pose, pos.x, pos.y)
    if (player.dead && rig.last?.dead) {
        rig.pose.tint = now < rig.hitUntil ? HIT_TINT : 0xffffff
        return updateDead(rig, now)
    }
    const sizes = theme.sizes
    const facing = player.facingLeft ? -1 : 1
    const localAim = clampAngle(facing === 1 ? pos.aimAngle : Math.PI - pos.aimAngle)
    const vy = player.velocityY ?? 0
    const speed = Math.abs(player.velocityX ?? 0)
    const grounded = player.isOnGround?.() ?? Math.abs(vy) < 0.05

    if (!player.dead) rig.pose.side = facing

    const reset =
        rig.last?.dead || (player.spawnProtection ?? 0) > (rig.last?.spawn ?? NaN) + 1 || gap > 150
    react(rig, player, pos, grounded, now)
    rig.pose.tint = now < rig.hitUntil ? HIT_TINT : 0xffffff
    if (player.dead) return updateDead(rig, now)
    rig.unseen = false
    rig.deadSince = null
    rig.ragdoll.active = false
    rig.pose.turn = 0
    rig.pose.drop = 0
    rig.pose.alpha = 1

    const m = rig.motion
    const floor = sizes.hipY + sizes.thigh + sizes.shin
    const feetY = pos.y + floor
    if (theme.weather) reflectPlayer(pos.x, feetY, rig.coatColor)
    const run = (rig.surface =
        !grounded && vy > 0 && grid ? findSurface(grid, pos.x, feetY) : undefined)
    updateMotion(
        m,
        player,
        pos,
        sizes,
        facing,
        grounded,
        run ? run.row * grid!.tileH - feetY : Infinity,
        dt,
        now,
        reset,
    )
    updateWeapon(m, player.currentWeapon, player.fireCooldown ?? 0, dt)
    rig.phase = m.phase
    rig.walk = m.walk
    rig.stance = m.stance
    rig.impact = m.impact
    if (m.landing) contactListener?.('landing', player.id, pos.x, feetY, m.impact)
    const runDirection = grounded && speed > RUN_DUST_SPEED ? Math.sign(player.velocityX) : 0
    if (runDirection) nudgeProps(pos.x, pos.y)
    if (reset || !grounded || m.landing) {
        rig.runDir = runDirection
        rig.pendingKick = false
    } else if (runDirection !== rig.runDir) {
        if (rig.runDir) contactListener?.('stop', player.id, pos.x, feetY, speed, rig.runDir)
        rig.runDir = runDirection
        rig.pendingKick = !!runDirection
    }
    if (m.plant) {
        contactListener?.(
            'plant',
            player.id,
            m.anchor,
            feetY,
            speed,
            rig.pendingKick ? -runDirection : 0,
        )
        rig.pendingKick = false
    }
    if (reset) rig.hitAt = -Infinity
    const response =
        now - rig.hitAt < 330 ? flinch(rig.damage, rig.hitDirection * facing, now - rig.hitAt) : 0
    const lean = m.lean + response
    const half = sizes.hipSpread / 2
    const reach = sizes.shin - ANKLE_HEIGHT
    const ankle = floor - SOLE - ANKLE_HEIGHT
    origin.y = m.hipY
    origin.x = m.hipX - half
    target.x = m.back.x
    target.y = ankle - m.back.y
    placeLimb(rig.backLeg, sizes.thigh, reach, 1)
    plantBoot(rig.backBoot, rig.backLeg.lower, m.back)
    origin.x = m.hipX + half
    target.x = m.front.x
    target.y = ankle - m.front.y
    placeLimb(rig.frontLeg, sizes.thigh, reach, 1)
    plantBoot(rig.frontBoot, rig.frontLeg.lower, m.front)

    const sin = Math.sin(lean),
        cos = Math.cos(lean)
    const shoulderX = m.hipX + sin * sizes.torso
    const shoulderY = m.hipY - cos * sizes.torso
    movePart(rig.torso, m.hipX, m.hipY)
    rig.torso.rotation = lean
    movePart(rig.head, shoulderX + sin * sizes.neck + m.headX, shoulderY - cos * sizes.neck)
    rig.head.rotation =
        response * 0.75 + m.headTurn + clamp(localAim * HEAD_TURN, -HEAD_TURN_MAX, HEAD_TURN_MAX)

    placeCloth(rig, m)

    const art = setWeapon(rig, player.currentWeapon)
    const grip = player.crouch
        ? PhysicsConstants.WEAPON_PIVOT.crouch
        : PhysicsConstants.WEAPON_PIVOT.stand
    const barrel = rig.barrel
    const room = wallRoom(pos, facing, grip, localAim, barrel + (art.reach ?? 0))
    muzzle(m, pos, grip, localAim, barrel, room)
    const cut = m.cut
    cropWeapon(rig, art, cut || Math.min(0, barrel - m.recoil - room))
    movePart(rig.weapon, m.tipX, m.tipY)
    rig.weapon.rotation = m.rotation
    rig.weapon.shown = true
    const tipX = pos.x + (m.tipX - m.cos * cut) * facing
    const tipY = pos.y + m.tipY - m.sin * cut
    setMuzzle(player.id, tipX, tipY, m.aimX, m.aimY)
    if (now >= rig.hitUntil && !(player.spawnProtection > 0)) registerRim(rig)
    if (m.fired) muzzleFlash(tipX, tipY, pos.aimAngle, player.currentWeapon)

    socket(rear, m, art.rearGrip, art.muzzle)
    if (art.frontGrip) {
        socket(front, m, art.frontGrip, art.muzzle)
        keepVisible(m, cut)
    } else {
        front.x = rear.x
        front.y = rear.y
    }
    if (m.grip.x === 1) {
        rig.rear.dx = rig.rear.x - rear.x
        rig.rear.dy = rig.rear.y - rear.y
        rig.front.dx = rig.front.x - front.x
        rig.front.dy = rig.front.y - front.y
    }
    hand(rig.rear, rear, m.grip.x, m.wrist)
    hand(rig.front, front, m.grip.x, -m.wrist)
    const armX = shoulderX + m.armX
    const spread = sizes.shoulderSpread / 2
    origin.y = shoulderY + m.elbow + 1
    origin.x = armX - spread
    target.x = rig.front.x
    target.y = rig.front.y
    placeLimb(rig.backArm, sizes.upperArm, sizes.foreArm, -1)
    origin.x = armX + spread
    target.x = rig.rear.x
    target.y = rig.rear.y
    placeLimb(rig.frontArm, sizes.upperArm, sizes.foreArm, -1)
}

function plantBoot(boot: Part, shin: Part, foot: Point) {
    boot.x = target.x
    boot.y = target.y
    boot.rotation = bootAngle(shin.rotation, foot.y)
}

function placeCloth(rig: Rig, m: Motion) {
    const { gear, hair, hairTip, torso, head, hooks } = rig
    if (hooks.gear) hang(gear, hooks.gear, torso, m.trailSway * CAPE_SWAY)
    else {
        movePart(gear, m.hipX - 4, m.hipY - 3)
        gear.rotation = m.sway
    }
    if (hooks.hair) hang(hair, hooks.hair, head, m.trailSway)
    if (hooks.hairTip) hang(hairTip, hooks.hairTip, hair, m.tipSway)
}

function hang(sprite: Part, { x, y }: Point, parent: Part, angle: number) {
    const c = Math.cos(parent.rotation),
        s = Math.sin(parent.rotation)
    movePart(sprite, parent.x + x * c - y * s, parent.y + x * s + y * c)
    sprite.rotation = angle
}

function react(rig: Rig, player: Player, pos: RenderPosition, grounded: boolean, now: number) {
    const { last, next: state } = rig
    state.health = player.health ?? 0
    state.vy = player.velocityY ?? 0
    state.vx = player.velocityX ?? 0
    state.dead = !!player.dead
    state.spawn = player.spawnProtection ?? 0
    state.grounded = grounded
    rig.last = state
    rig.next = last ?? createState()
    if (!last) {
        rig.unseen = state.dead
        if (!state.dead && state.spawn > 0) playerSpawn(pos.x, pos.y, skinTint(rig))
        return
    }
    const weapon = hitWeapon(player)
    const direction = hitDirection(player, last.vx)
    if (!last.dead && (state.dead || state.health < last.health)) {
        rig.killerWeapon = weapon
        rig.vx = last.vx
        rig.vy = last.vy
        rig.hitAt = now
        rig.hitDirection = direction
        rig.damage = last.health - state.health
    }
    if (state.dead && !last.dead)
        playerDeath(pos.x, pos.y, skinTint(rig), theme.deathPowder?.(rig.look))
    if (state.dead) return
    if (state.spawn > last.spawn + 1 || (last.dead && !state.dead))
        playerSpawn(pos.x, pos.y, skinTint(rig))
    if (state.health < last.health && !last.dead) {
        rig.hitUntil = now + HIT_FLASH_MS
        playerHit(pos.x, pos.y)
    }
}

function createState(): RigState {
    return { health: 0, vx: 0.5, vy: 0.5, dead: false, spawn: 0, grounded: false }
}

function skinTint(rig: Rig) {
    return parseInt(theme.skinColor(rig.skinId).slice(1), 16)
}

function hand(out: Grip, target: Point, blend: number, give: number) {
    out.x = target.x + out.dx * blend
    out.y = target.y + out.dy * blend + give
}

function updateDead(rig: Rig, now: number) {
    const m = rig.motion
    const { hipY, thigh, shin } = theme.sizes
    const feet = hipY + thigh + shin
    const d = rig.ragdoll
    if (rig.deadSince === null) {
        rig.deathGrid = grid
        rig.deathTheme = theme
        rig.deadSince = now
        rig.settled = false
        rig.fall = rig.hitDirection || -m.facing
        const run = grid && findSurface(grid, rig.pose.x, rig.pose.y + feet)
        rig.floor = run ? run.row * grid!.tileH : Infinity
        if (quality.fx.ragdoll && grid && !rig.unseen) releaseRagdoll(rig, d, grid)
    }
    rig.weapon.shown = false
    const t = now - rig.deadSince
    rig.pose.alpha = t > DEATH_FADE_MS ? Math.max(0, 1 - (t - DEATH_FADE_MS) / 600) : 1
    if (rig.unseen || grid !== rig.deathGrid || theme !== rig.deathTheme || t >= 2000) {
        rig.pose.alpha = 0
        d.active = false
        rig.unseen = true
        return
    }
    const dull = Math.min(1, t / 275)
    rig.pose.alpha *= 1 - 0.28 * dull
    rig.pose.tint = (255 - Math.round(dull * 80)) * 0x010101
    if (d.active) {
        if (advanceRagdoll(d, t)) drawRagdoll(rig, d, t)
        return
    }
    if (rig.settled && rig.settledY === rig.pose.y) return
    rig.settled = t > DEATH_FALL_MS + 650
    rig.settledY = rig.pose.y
    const k = Math.min(1, t / DEATH_FALL_MS)
    const settle = Math.max(0, t - DEATH_FALL_MS)
    const rebound = Math.sin(settle * 0.032) * Math.exp(-settle / 85)
    rig.pose.side = m.facing
    const angle = (rig.pose.turn = rig.fall * (1.51 * k * k * (2 - k) - 0.14 * rebound))
    const c = Math.cos(angle),
        s = Math.sin(angle) * m.facing
    const support = Math.max(
        (feet - SOLE) * c + Math.max(m.front.x * s, m.back.x * s) + SOLE,
        (rig.head.y - 5) * c + rig.head.x * s + 5,
        rig.front.y * c + rig.front.x * s + 2,
        rig.rear.y * c + rig.rear.x * s + 2,
        5,
    )
    const drop = Number.isFinite(rig.floor) ? Math.max(0, rig.floor - rig.pose.y - feet) * k * k : 0
    rig.pose.drop = feet + drop - support - 2 * Math.abs(rebound)
    placeCloth(rig, m)
}

function placeLimb(limb: Limb, a: number, b: number, bendSign: number) {
    const dx = target.x - origin.x
    const dy = target.y - origin.y
    const d = Math.sqrt(dx * dx + dy * dy)
    if (d >= a + b) {
        const scale = d / (a + b)
        const angle = Math.atan2(-dx, dy)
        movePart(limb.upper, origin.x, origin.y)
        movePart(limb.lower, origin.x + (dx * a) / (a + b), origin.y + (dy * a) / (a + b))
        limb.upper.rotation = limb.lower.rotation = angle
        stretch(limb, scale)
        return
    }
    const reach = Math.max(d, Math.abs(a - b) + 0.01)
    const along = (a * a + reach * reach - b * b) / (2 * reach)
    const side = bendSign * Math.sqrt(Math.max(0, a * a - along * along))
    const ux = d ? dx / d : 1,
        uy = d ? dy / d : 0
    const ex = ux * along + uy * side,
        ey = uy * along - ux * side
    const upperAngle = Math.atan2(ey, ex)
    const lowerAngle = Math.atan2(uy * reach - ey, ux * reach - ex)
    if (limb.stretch !== 1) stretch(limb, 1)
    movePart(limb.upper, origin.x, origin.y)
    limb.upper.rotation = upperAngle - Math.PI / 2
    movePart(limb.lower, origin.x + ex, origin.y + ey)
    limb.lower.rotation = lowerAngle - Math.PI / 2
}

function stretch(limb: Limb, scale: number) {
    limb.stretch = scale
    limb.upper.stretch = scale
    limb.lower.stretch = scale
}

function wallRoom(pos: RenderPosition, facing: number, grip: Point, aim: number, barrel: number) {
    const world = facing === 1 ? aim : Math.PI - aim
    const hit = Physics.rayTrace(pos.x + grip.x * facing, pos.y + grip.y, world, barrel + WALL_GAP)
    return hit.hitWall ? Math.max(0, hit.distance - WALL_GAP) : Infinity
}

function keepVisible(m: Motion, cut: number) {
    const along = (front.x - m.tipX) * m.cos + (front.y - m.tipY) * m.sin + cut
    if (along <= -GRIP_MARGIN) return
    const shift = along + GRIP_MARGIN
    front.x -= m.cos * shift
    front.y -= m.sin * shift
    if ((front.x - rear.x) * m.cos + (front.y - rear.y) * m.sin > 0) return
    front.x = rear.x
    front.y = rear.y
}

function cropWeapon(rig: Rig, art: WeaponArt, cut: number) {
    const step = Math.max(-(art.reach ?? 0), Math.round(cut * 2) / 2)
    if (rig.weaponCut === step) return
    rig.weaponCut = step
    const full = gearFor(rig.density).frames[`weapon${rig.weaponId}`]
    const whole = art.canvas.width / art.density
    const width = Math.min(whole, Math.max(1 / art.density, art.muzzle.x - step))
    rig.weapon.width = width
    rig.weaponFrame.right = full.left + ((full.right - full.left) * width) / whole
}

function socket(out: Point, m: Motion, point: Point, origin: Point) {
    const x = point.x - origin.x
    const y = point.y - origin.y
    out.x = m.tipX + x * m.cos - y * m.sin
    out.y = m.tipY + x * m.sin + y * m.cos
}

function setWeapon(rig: Rig, weaponId: number) {
    if (rig.art && rig.weaponId === weaponId) return rig.art
    const { weapons, frames } = gearFor(rig.density)
    const art = (rig.art = weapons[weaponId])
    rig.barrel = PhysicsConstants.getBarrelLength(weaponId)
    rig.weaponId = weaponId
    rig.weaponCut = undefined
    Object.assign(rig.weaponFrame, frames[`weapon${weaponId}`])
    dressPart(rig.weapon, art, rig.weaponFrame)
    rig.weapon.pivotX = art.muzzle.x
    rig.weapon.pivotY = art.muzzle.y
    return art
}

function applyParts(rig: Rig) {
    rig.backLeg.stretch = rig.frontLeg.stretch = rig.backArm.stretch = rig.frontArm.stretch = 1
    rig.density = getView().density
    if (theme.weather) rig.coatColor = skinTint(rig)
    const looks = (rig.looks = looksOf(rig))
    const { front, back, frames } = looks
    rig.hooks.gear = front.gear?.at ?? null
    rig.hooks.hair = front.hair?.at ?? null
    rig.hooks.hairTip = front.hairTip?.at ?? null
    dressPart(rig.gear, front.gear, frames['front.gear'])
    dressPart(rig.hair, front.hair, frames['front.hair'])
    dressPart(rig.hairTip, front.hairTip, frames['front.hairTip'])
    dressPart(rig.torso, front.torso, frames['front.torso'])
    dressPart(rig.head, front.head, frames['front.head'])
    dressPart(rig.frontBoot, front.boot, frames['front.boot'])
    dressPart(rig.backBoot, back.boot, frames['back.boot'])
    layerBoot(rig.behind, rig.backLeg.lower, rig.backBoot, front.boot.tucked)
    layerBoot(rig.behind, rig.frontLeg.lower, rig.frontBoot, front.boot.tucked)
    dressPart(rig.frontArm.upper, front.upperArm, frames['front.upperArm'])
    dressPart(rig.frontArm.lower, front.foreArm, frames['front.foreArm'])
    dressPart(rig.frontLeg.upper, front.thigh, frames['front.thigh'])
    dressPart(rig.frontLeg.lower, front.shin, frames['front.shin'])
    dressPart(rig.backArm.upper, back.upperArm, frames['back.upperArm'])
    dressPart(rig.backArm.lower, back.foreArm, frames['back.foreArm'])
    dressPart(rig.backLeg.upper, back.thigh, frames['back.thigh'])
    dressPart(rig.backLeg.lower, back.shin, frames['back.shin'])
    rig.weaponId = -1
}

function layerBoot(parts: Part[], shin: Part, boot: Part, tucked = false) {
    const at = Math.min(parts.indexOf(shin), parts.indexOf(boot))
    parts[at] = tucked ? boot : shin
    parts[at + 1] = tucked ? shin : boot
}

function looksOf({ skinId, look, density }: Rig) {
    const key = `${theme.id}:${skinId}:${look}:${density}`
    let looks = looksCache.get(key)
    if (looks) return looks
    const color = theme.skinColor(skinId)
    const front = theme.character(color, look, 0, density)
    const back = theme.character(color, look, BACK_SHADE, density)
    const pictures = {} as Record<FrontPart | BackPart, HTMLCanvasElement>
    for (const name of Object.keys(front) as (keyof CharacterArt)[])
        if (front[name]) pictures[`front.${name}`] = front[name].canvas
    for (const name of BACK_PARTS) pictures[`back.${name}`] = back[name].canvas
    looks = { ...packAtlas(pictures, LOOKS_WIDTH), front, back }
    looksCache.set(key, looks)
    return looks
}

function clamp(v: number, lo: number, hi: number) {
    return v < lo ? lo : v > hi ? hi : v
}

function clampAngle(a: number) {
    let v = a
    while (v > Math.PI) v -= Math.PI * 2
    while (v < -Math.PI) v += Math.PI * 2
    return v
}

function releaseRagdoll(rig: Rig, d: Ragdoll, grid: SolidGrid) {
    const p = d.points,
        f = rig.pose.side
    const sizes = theme.sizes
    seedPoint(p[0], rig, rig.torso)
    seedPoint(p[1], rig, rig.torso, -sizes.torso)
    seedPoint(p[2], rig, rig.head)
    seedLimb(p, 3, rig, rig.backArm, sizes.foreArm)
    seedLimb(p, 5, rig, rig.frontArm, sizes.foreArm)
    seedLimb(p, 7, rig, rig.backLeg, sizes.shin)
    seedLimb(p, 9, rig, rig.frontLeg, sizes.shin)
    startRagdoll(d, grid, sizes, f, rig.vx, rig.vy, rig.fall, rig.killerWeapon)
}

function seedPoint(p: RagdollPoint, rig: Rig, s: Part, length = 0) {
    p.x = rig.pose.x + rig.pose.side * (s.x - Math.sin(s.rotation) * length)
    p.y = rig.pose.y + s.y + Math.cos(s.rotation) * length
}

function seedLimb(points: RagdollPoint[], i: number, rig: Rig, limb: Limb, length: number) {
    seedPoint(points[i], rig, limb.lower)
    seedPoint(points[i + 1], rig, limb.lower, length * limb.stretch)
}

function drawRagdoll(rig: Rig, d: Ragdoll, t: number) {
    const p = d.points
    posePart(rig, rig.torso, p[0], p[1].angle + Math.PI / 2)
    posePart(rig, rig.head, p[2], p[2].angle + Math.PI / 2)
    poseLimb(rig, rig.backArm, p, 1, 3)
    poseLimb(rig, rig.frontArm, p, 1, 5)
    poseLimb(rig, rig.backLeg, p, 0, 7)
    poseLimb(rig, rig.frontLeg, p, 0, 9)
    fallenBoot(rig.backBoot, rig.backLeg.lower)
    fallenBoot(rig.frontBoot, rig.frontLeg.lower)
    const { gear, hair, hairTip, torso, head, hooks } = rig
    const tilt = clampAngle(torso.rotation)
    const trail = tilt * Math.min(1, t / 370)
    if (gear.shown) {
        if (hooks.gear) hang(gear, hooks.gear, torso, trail)
        else {
            movePart(
                gear,
                torso.x - 4 * Math.cos(tilt) + 3 * Math.sin(tilt),
                torso.y - 4 * Math.sin(tilt) - 3 * Math.cos(tilt),
            )
            gear.rotation = tilt
        }
    }
    if (hooks.hair) hang(hair, hooks.hair, head, trail)
    if (hooks.hairTip) hang(hairTip, hooks.hairTip, hair, trail * 0.93)
}

function fallenBoot(boot: Part, shin: Part) {
    const length = theme.sizes.shin - ANKLE_HEIGHT
    boot.rotation = shin.rotation
    movePart(
        boot,
        shin.x - Math.sin(shin.rotation) * length,
        shin.y + Math.cos(shin.rotation) * length,
    )
}

function poseLimb(rig: Rig, limb: Limb, p: RagdollPoint[], base: number, i: number) {
    if (limb.stretch !== 1) stretch(limb, 1)
    posePart(rig, limb.upper, p[base], p[i].angle - Math.PI / 2)
    posePart(rig, limb.lower, p[i], p[i + 1].angle - Math.PI / 2)
}

function posePart(rig: Rig, s: Part, p: RagdollPoint, angle: number) {
    movePart(s, (p.x - rig.pose.x) * rig.pose.side, p.y - rig.pose.y)
    s.rotation = angle
}
