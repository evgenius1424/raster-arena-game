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
    createMotion,
    updateMotion,
    updateWeapon,
    muzzle,
    type Motion,
} from './motion'
import { findSurface } from './surface'
import * as PIXI from 'pixi.js'
import { activeTheme as theme } from '../themes/active'
import { WeaponId } from '../core/weaponId'
import { getView, type RenderPosition } from './camera'
import { now as clockNow } from './clock'
import { canvasTexture } from './textures'
import { Physics, PhysicsConstants } from '../game/physics'
import { muzzleFlash, playerDeath, playerHit, playerSpawn, setMuzzle } from './effects'
import type { Art, CharacterArt, Point, SolidGrid, ThemePack, WeaponArt } from '../themes/types'
import type { Run } from '../themes/grid'
import type { Shadow } from './shadows'
import type { Player } from '../game/player'

const BACK_SHADE = 0.38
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

export type RigRoot = PIXI.Container & { ragdoll: Ragdoll }

export interface Rig {
    root: RigRoot
    body: PIXI.Container
    skinId: string
    look: number
    density: number
    backArm: Limb
    frontArm: Limb
    backLeg: Limb
    frontLeg: Limb
    rim: PIXI.Sprite
    torso: PIXI.Sprite
    head: PIXI.Sprite
    hair: PartSprite
    hairTip: PartSprite
    gear: PartSprite
    weapon: PIXI.Sprite
    weaponId: number
    art: WeaponArt | null
    barrel: number
    weaponCut?: number
    weaponCutArt?: WeaponArt
    rear: Grip
    front: Grip
    motion: Motion
    phase: number
    stance: number
    impact: number
    walk: number
    lastTime: number
    last: RigState | null
    baseTint: number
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
    shadow?: Shadow
    seen: number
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
    upper: PIXI.Sprite
    lower: PIXI.Sprite
    stretch: number
}

interface Grip extends Point {
    dx: number
    dy: number
}

type PartSprite = PIXI.Sprite & { at?: Point }

interface Part {
    art: Art
    texture: PIXI.Texture
}

type Parts = Partial<Record<keyof CharacterArt, Part>>

let grid: SolidGrid | undefined
let contactListener: ContactListener | undefined

export function setRigGrid(map: SolidGrid) {
    grid = map
}
export function onRigContact(listener: ContactListener) {
    contactListener = listener
}

const partCache = new Map<string, Parts>()
const weaponCache = new Map<string, PIXI.Texture>()

export function createRig(skinId: string, look = 0) {
    const root = Object.assign(new PIXI.Container(), { ragdoll: createRagdoll() })
    const body = new PIXI.Container()
    root.addChild(body)
    const s = () => new PIXI.Sprite()
    const limb = () => ({ upper: s(), lower: s(), stretch: 1 })
    const rig: Rig = {
        root,
        body,
        skinId,
        look,
        density: 0,
        backArm: limb(),
        frontArm: limb(),
        backLeg: limb(),
        frontLeg: limb(),
        rim: s(),
        torso: s(),
        head: s(),
        hair: s(),
        hairTip: s(),
        weapon: s(),
        weaponId: -1,
        art: null,
        barrel: 0,
        phase: 0,
        stance: 0,
        impact: 0,
        walk: 0,
        motion: createMotion(),
        gear: s(),
        rear: { x: 0, y: 0, dx: 0, dy: 0 },
        front: { x: 0, y: 0, dx: 0, dy: 0 },
        deadSince: null,
        lastTime: 0,
        baseTint: 0xffffff,
        coatColor: 0,
        hitUntil: 0,
        hitAt: -Infinity,
        hitDirection: 0,
        damage: 0,
        vx: 0,
        vy: 0,
        last: null,
        runDir: 0,
        pendingKick: false,
        seen: 0,
        unseen: false,
        settled: false,
        settledY: 0,
        fall: 0,
        floor: Infinity,
    }
    body.addChild(
        rig.backArm.upper,
        rig.backArm.lower,
        rig.backLeg.upper,
        rig.backLeg.lower,
        rig.gear,
        rig.torso,
        rig.frontLeg.upper,
        rig.frontLeg.lower,
        rig.hairTip,
        rig.hair,
        rig.head,
        rig.rim,
        rig.weapon,
        rig.frontArm.upper,
        rig.frontArm.lower,
    )
    applyParts(rig)
    return rig
}

export function destroyRig(rig: Rig) {
    rig.root.destroy({ children: true })
}

// Half-pixel cuts share the base source. Prepare their frames before the first wall contact.
export function prepareWeapons(renderer: PIXI.WebGLRenderer, density: number) {
    for (const id of Object.values(WeaponId)) {
        const art = theme.weapon(id, density)
        renderer.texture.bind(weaponTexture(id, art))
        for (let step = -(art.reach ?? 0); step <= art.muzzle.x; step += 0.5)
            croppedTexture(id, art, step)
    }
}

export function weaponSprite(weaponId: number) {
    const art = theme.weapon(weaponId, getView().density)
    const sprite = new PIXI.Sprite(weaponTexture(weaponId, art))
    sprite.anchor.set(0.5)
    sprite.scale.set(1 / art.density)
    return sprite
}

export function updateRig(rig: Rig, player: Player, pos: RenderPosition) {
    if (rig.density !== getView().density) applyParts(rig)
    const now = clockNow()
    const dt = rig.lastTime ? Math.min(50, now - rig.lastTime) / 16.67 : 1
    const gap = now - rig.lastTime
    rig.lastTime = now

    rig.rim.visible = false
    if (!player.dead || !rig.last) rig.root.position.set(pos.x, pos.y)
    if (player.dead && rig.last?.dead) {
        rig.body.tint = now < rig.hitUntil ? HIT_TINT : rig.baseTint
        return updateDead(rig, now)
    }
    const sizes = theme.sizes
    const facing = player.facingLeft ? -1 : 1
    const localAim = clampAngle(facing === 1 ? pos.aimAngle : Math.PI - pos.aimAngle)
    const vy = player.velocityY ?? 0
    const speed = Math.abs(player.velocityX ?? 0)
    const grounded = player.isOnGround?.() ?? Math.abs(vy) < 0.05

    if (!player.dead) rig.body.scale.x = facing

    const reset =
        rig.last?.dead || (player.spawnProtection ?? 0) > (rig.last?.spawn ?? NaN) + 1 || gap > 150
    react(rig, player, pos, grounded, now)
    rig.body.tint = now < rig.hitUntil ? HIT_TINT : rig.baseTint
    if (player.dead) return updateDead(rig, now)
    rig.unseen = false
    rig.deadSince = null
    rig.root.ragdoll.active = false
    rig.body.rotation = 0
    rig.body.y = 0
    rig.root.alpha = 1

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
    const hip = { x: m.hipX, y: m.hipY }
    if (reset) rig.hitAt = -Infinity
    const response =
        now - rig.hitAt < 330 ? flinch(rig.damage, rig.hitDirection * facing, now - rig.hitAt) : 0
    const lean = m.lean + response
    const half = sizes.hipSpread / 2
    placeLimb(
        rig.backLeg,
        { x: hip.x - half, y: hip.y },
        { x: m.back.x, y: floor - SOLE - m.back.y },
        sizes.thigh,
        sizes.shin,
        1,
    )
    placeLimb(
        rig.frontLeg,
        { x: hip.x + half, y: hip.y },
        { x: m.front.x, y: floor - SOLE - m.front.y },
        sizes.thigh,
        sizes.shin,
        1,
    )

    const sin = Math.sin(lean),
        cos = Math.cos(lean)
    const shoulderX = hip.x + sin * sizes.torso
    const shoulderY = hip.y - cos * sizes.torso
    rig.torso.position.set(hip.x, hip.y)
    rig.torso.rotation = lean
    rig.head.position.set(shoulderX + sin * sizes.neck + m.headX, shoulderY - cos * sizes.neck)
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
    const dir = { x: m.cos, y: m.sin }
    const tip = { x: m.tipX, y: m.tipY }
    cropWeapon(rig, art, cut || Math.min(0, barrel - m.recoil - room))
    rig.weapon.position.set(tip.x, tip.y)
    rig.weapon.rotation = m.rotation
    rig.weapon.visible = true
    const end = { x: tip.x - dir.x * cut, y: tip.y - dir.y * cut }
    const tipX = pos.x + end.x * facing
    const tipY = pos.y + end.y
    setMuzzle(player.id, tipX, tipY, m.aimX, m.aimY)
    if (now >= rig.hitUntil && !(player.spawnProtection > 0)) registerRim(rig)
    if (m.fired) muzzleFlash(tipX, tipY, pos.aimAngle, player.currentWeapon)

    const rear = socket(tip, dir, art.rearGrip, art.muzzle)
    const front = art.frontGrip
        ? keepVisible(socket(tip, dir, art.frontGrip, art.muzzle), rear, end, dir)
        : rear
    if (m.grip.x === 1) {
        rig.rear.dx = rig.rear.x - rear.x
        rig.rear.dy = rig.rear.y - rear.y
        rig.front.dx = rig.front.x - front.x
        rig.front.dy = rig.front.y - front.y
    }
    hand(rig.rear, rear, m.grip.x, m.wrist)
    hand(rig.front, front, m.grip.x, -m.wrist)
    const armX = shoulderX + m.armX,
        armY = shoulderY + m.elbow + 1
    const spread = sizes.shoulderSpread / 2
    placeLimb(
        rig.backArm,
        { x: armX - spread, y: armY },
        rig.front,
        sizes.upperArm,
        sizes.foreArm,
        -1,
    )
    placeLimb(
        rig.frontArm,
        { x: armX + spread, y: armY },
        rig.rear,
        sizes.upperArm,
        sizes.foreArm,
        -1,
    )
}

function placeCloth(rig: Rig, m: Motion) {
    const { gear, hair, hairTip, torso, head } = rig
    if (gear.at) hang(gear, torso, m.trailSway * CAPE_SWAY)
    else {
        gear.position.set(m.hipX - 4, m.hipY - 3)
        gear.rotation = m.sway
    }
    if (!hair.visible) return
    hang(hair, head, m.trailSway)
    hang(hairTip, hair, m.tipSway)
}

function hang(sprite: PartSprite, parent: PIXI.Sprite, angle: number) {
    const c = Math.cos(parent.rotation),
        s = Math.sin(parent.rotation)
    const { x, y } = sprite.at!
    sprite.position.set(parent.x + x * c - y * s, parent.y + x * s + y * c)
    sprite.rotation = angle
}

function react(rig: Rig, player: Player, pos: RenderPosition, grounded: boolean, now: number) {
    const state: RigState = {
        health: player.health ?? 0,
        vy: player.velocityY ?? 0,
        vx: player.velocityX ?? 0,
        dead: !!player.dead,
        spawn: player.spawnProtection ?? 0,
        grounded,
    }
    const last = rig.last
    rig.last = state
    if (!last) {
        rig.unseen = state.dead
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
    const d = rig.root.ragdoll
    if (rig.deadSince === null) {
        rig.deathGrid = grid
        rig.deathTheme = theme
        rig.deadSince = now
        rig.settled = false
        rig.fall = rig.hitDirection || -m.facing
        const run = grid && findSurface(grid, rig.root.x, rig.root.y + feet)
        rig.floor = run ? run.row * grid!.tileH : Infinity
        if (quality.fx.ragdoll && grid && !rig.unseen) releaseRagdoll(rig, d, grid)
    }
    rig.weapon.visible = false
    const t = now - rig.deadSince
    rig.root.alpha = t > DEATH_FADE_MS ? Math.max(0, 1 - (t - DEATH_FADE_MS) / 600) : 1
    if (rig.unseen || grid !== rig.deathGrid || theme !== rig.deathTheme || t >= 2000) {
        rig.root.alpha = 0
        d.active = false
        rig.unseen = true
        return
    }
    const dull = Math.min(1, t / 275)
    rig.root.alpha *= 1 - 0.28 * dull
    rig.body.tint = (255 - Math.round(dull * 80)) * 0x010101
    if (d.active) {
        if (advanceRagdoll(d, t)) drawRagdoll(rig, d, t)
        return
    }
    if (rig.settled && rig.settledY === rig.root.y) return
    rig.settled = t > DEATH_FALL_MS + 650
    rig.settledY = rig.root.y
    const k = Math.min(1, t / DEATH_FALL_MS)
    const settle = Math.max(0, t - DEATH_FALL_MS)
    const rebound = Math.sin(settle * 0.032) * Math.exp(-settle / 85)
    rig.body.scale.x = m.facing
    const angle = (rig.body.rotation = rig.fall * (1.51 * k * k * (2 - k) - 0.14 * rebound))
    const c = Math.cos(angle),
        s = Math.sin(angle) * m.facing
    const support = Math.max(
        (feet - SOLE) * c + Math.max(m.front.x * s, m.back.x * s) + SOLE,
        (rig.head.y - 5) * c + rig.head.x * s + 5,
        rig.front.y * c + rig.front.x * s + 2,
        rig.rear.y * c + rig.rear.x * s + 2,
        5,
    )
    const drop = Number.isFinite(rig.floor) ? Math.max(0, rig.floor - rig.root.y - feet) * k * k : 0
    rig.body.y = feet + drop - support - 2 * Math.abs(rebound)
    placeCloth(rig, m)
}

function placeLimb(
    limb: Limb,
    origin: Point,
    target: Point,
    a: number,
    b: number,
    bendSign: number,
) {
    const dx = target.x - origin.x
    const dy = target.y - origin.y
    const d = Math.sqrt(dx * dx + dy * dy)
    if (d >= a + b) {
        const scale = d / (a + b)
        const angle = Math.atan2(-dx, dy)
        limb.upper.position.set(origin.x, origin.y)
        limb.lower.position.set(origin.x + (dx * a) / (a + b), origin.y + (dy * a) / (a + b))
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
    limb.upper.position.set(origin.x, origin.y)
    limb.upper.rotation = upperAngle - Math.PI / 2
    limb.lower.position.set(origin.x + ex, origin.y + ey)
    limb.lower.rotation = lowerAngle - Math.PI / 2
}

function stretch(limb: Limb, scale: number) {
    limb.stretch = scale
    limb.upper.scale.y = limb.upper.scale.x * scale
    limb.lower.scale.y = limb.lower.scale.x * scale
}

function wallRoom(pos: RenderPosition, facing: number, grip: Point, aim: number, barrel: number) {
    const world = facing === 1 ? aim : Math.PI - aim
    const hit = Physics.rayTrace(pos.x + grip.x * facing, pos.y + grip.y, world, barrel + WALL_GAP)
    return hit.hitWall ? Math.max(0, hit.distance - WALL_GAP) : Infinity
}

function keepVisible(point: Point, rear: Point, end: Point, dir: Point) {
    const along = (point.x - end.x) * dir.x + (point.y - end.y) * dir.y
    if (along <= -GRIP_MARGIN) return point
    const shift = along + GRIP_MARGIN
    const fixed = { x: point.x - dir.x * shift, y: point.y - dir.y * shift }
    const back = (fixed.x - rear.x) * dir.x + (fixed.y - rear.y) * dir.y
    return back > 0 ? fixed : rear
}

function cropWeapon(rig: Rig, art: WeaponArt, cut: number) {
    const reach = art.reach ?? 0
    const step = Math.max(-reach, Math.round(cut * 2) / 2)
    if (rig.weaponCut === step && rig.weaponCutArt === art) return
    rig.weaponCut = step
    rig.weaponCutArt = art
    const tex = croppedTexture(rig.weaponId, art, step)
    rig.weapon.texture = tex
    rig.weapon.anchor.set(
        (art.muzzle.x * art.density) / tex.frame.width,
        (art.muzzle.y * art.density) / tex.frame.height,
    )
}

function croppedTexture(weaponId: number, art: WeaponArt, step: number) {
    const reach = art.reach ?? 0
    const key = `${theme.id}:${weaponId}:${art.density}:${step}`
    let tex = weaponCache.get(key)
    if (!tex) {
        const base = weaponTexture(weaponId, art)
        const width =
            step > -reach
                ? Math.max(1, Math.round((art.muzzle.x - step) * art.density))
                : art.canvas.width
        tex = new PIXI.Texture({
            source: base.source,
            frame: new PIXI.Rectangle(0, 0, width, art.canvas.height),
        })
        weaponCache.set(key, tex)
    }
    return tex
}

function socket(pivot: Point, dir: Point, point: Point, origin: Point) {
    const lx = point.x - origin.x
    const ly = point.y - origin.y
    const c = dir.x,
        s = dir.y
    return { x: pivot.x + lx * c - ly * s, y: pivot.y + lx * s + ly * c }
}

function setWeapon(rig: Rig, weaponId: number) {
    if (rig.art && rig.weaponId === weaponId) return rig.art
    const art = (rig.art = theme.weapon(weaponId, rig.density))
    rig.barrel = PhysicsConstants.getBarrelLength(weaponId)
    rig.weaponId = weaponId
    rig.weapon.texture = weaponTexture(weaponId, art)
    anchor(rig.weapon, { ...art, pivot: art.muzzle })
    return art
}

function weaponTexture(weaponId: number, art: WeaponArt) {
    const key = `${theme.id}:${weaponId}:${art.density}`
    let tex = weaponCache.get(key)
    if (!tex) {
        tex = canvasTexture(art.canvas)
        weaponCache.set(key, tex)
    }
    return tex
}

function applyParts(rig: Rig) {
    rig.backLeg.stretch = rig.frontLeg.stretch = rig.backArm.stretch = rig.frontArm.stretch = 1
    rig.density = getView().density
    if (theme.weather) rig.coatColor = skinTint(rig)
    const front = getParts(rig, 0)
    const back = getParts(rig, BACK_SHADE)
    setPart(rig.gear, front.gear)
    setPart(rig.hair, front.hair)
    setPart(rig.hairTip, front.hairTip)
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

function getParts({ skinId, look, density }: Rig, shade: number) {
    const key = `${theme.id}:${skinId}:${look}:${density}:${shade}`
    let parts = partCache.get(key)
    if (parts) return parts
    const art = theme.character(theme.skinColor(skinId), look, shade, density)
    parts = Object.fromEntries(
        Object.entries(art).map(([name, part]) => [
            name,
            { art: part, texture: canvasTexture(part.canvas) },
        ]),
    ) as Parts
    partCache.set(key, parts)
    return parts
}

function setPart(sprite: PartSprite, part: Part | undefined) {
    sprite.visible = !!part
    if (!part) return
    sprite.at = part.art.at
    sprite.texture = part.texture
    anchor(sprite, part.art)
}

function anchor(sprite: PIXI.Sprite, art: Art) {
    sprite.anchor.set(
        (art.pivot.x * art.density) / art.canvas.width,
        (art.pivot.y * art.density) / art.canvas.height,
    )
    sprite.scale.set(1 / art.density)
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
        f = rig.body.scale.x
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

function seedPoint(p: RagdollPoint, rig: Rig, s: PIXI.Sprite, length = 0) {
    p.x = rig.root.x + rig.body.scale.x * (s.x - Math.sin(s.rotation) * length)
    p.y = rig.root.y + s.y + Math.cos(s.rotation) * length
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
    const { gear, hair, hairTip, torso, head } = rig
    const tilt = clampAngle(torso.rotation)
    const trail = tilt * Math.min(1, t / 370)
    if (gear.visible) {
        if (gear.at) hang(gear, torso, trail)
        else {
            gear.position.set(
                torso.x - 4 * Math.cos(tilt) + 3 * Math.sin(tilt),
                torso.y - 4 * Math.sin(tilt) - 3 * Math.cos(tilt),
            )
            gear.rotation = tilt
        }
    }
    if (hair.visible) hang(hair, head, trail)
    if (hairTip.visible) hang(hairTip, hair, trail * 0.93)
}

function poseLimb(rig: Rig, limb: Limb, p: RagdollPoint[], base: number, i: number) {
    if (limb.stretch !== 1) stretch(limb, 1)
    posePart(rig, limb.upper, p[base], p[i].angle - Math.PI / 2)
    posePart(rig, limb.lower, p[i], p[i + 1].angle - Math.PI / 2)
}

function posePart(rig: Rig, s: PIXI.Sprite, p: RagdollPoint, angle: number) {
    s.position.set((p.x - rig.root.x) * rig.body.scale.x, p.y - rig.root.y)
    s.rotation = angle
}
