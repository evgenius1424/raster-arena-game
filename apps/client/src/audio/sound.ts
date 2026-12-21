import { activeTheme } from '../themes/active'
import type { SoundId } from '../themes/types'
import { createEngine, type PlayOptions } from './engine'
import type { Point, SoundGrid } from './spatial'

export type { SoundGrid }

export interface SoundPlayer {
    id: number | string
    x: number
    y: number
    dead: boolean
    currentWeapon?: number
    quadDamage?: boolean
    quadTimer?: number
}

export interface SoundProjectile {
    id: number | string
    type: string
    x: number
    y: number
    velocityX?: number
    velocityY?: number
    active?: boolean
}

export type Emitter =
    | { kind: 'point'; id: SoundId; x: number; y: number; gain?: number }
    | { kind: 'line'; id: SoundId; x1: number; y1: number; x2: number; y2: number; gain?: number }
    | { kind: 'zone'; id: SoundId; x: number; y: number; w: number; h: number; gain?: number }

export interface FrameInput {
    players: SoundPlayer[]
    projectiles: SoundProjectile[]
    tickMs: number
}

const VOLUME_KEY = 'volume'
const DEFAULT_VOLUME = 0.7
const params = new URLSearchParams(location.search)

const FIRE: Record<number, SoundId> = {
    0: 'melee',
    1: 'machine',
    2: 'shotgun',
    3: 'grenade',
    4: 'rocket',
    5: 'rail',
    6: 'plasma',
    7: 'shaftStart',
    8: 'bfg',
}
const SHAFT = 7
const SHOTGUN = 2
const RAIL = 5
const FLY: Record<string, SoundId> = { rocket: 'rocketFly', plasma: 'plasmaFly', bfg: 'bfgFly' }
const EXPLODE: Record<string, SoundId> = {
    rocket: 'explodeRocket',
    grenade: 'explodeGrenade',
    plasma: 'explodePlasma',
    bfg: 'explodeBfg',
}
const PICKUP: Record<string, SoundId> = {
    health5: 'pickupHealth5',
    health25: 'pickupHealth25',
    health50: 'pickupHealth50',
    health100: 'pickupMega',
    armor50: 'pickupArmor',
    armor100: 'pickupArmorHeavy',
    quad: 'pickupPower',
}
const BIG_ITEMS = new Set(['health100', 'armor100', 'quad'])

const STRIDE = 30
const WALK_SPEED = 40
const JUMP_SPEED = 120
const LAND_SPEED = 260
const HARD_LANDING = 900
const FEET_PROBE = 2
const FEET_SPREAD = 7
const SHAFT_HOLD = 0.12
const RACK_DELAY = 0.32
const RAIL_HUM_DELAY = 1.05
const POWER_WARN_SECONDS = 3
const BOUNCE_SPEED = 60
const GIB_DAMAGE = 60

interface Track {
    x: number
    y: number
    vy: number
    grounded: boolean
    stride: number
    dead: boolean
    quad: boolean
    warned: boolean
    weapon: number
}

const engine = createEngine(activeTheme, {
    legacy: params.get('sound') === 'legacy',
    flat: params.get('mix') === 'flat',
})

const state = {
    volume: readVolume(),
    local: null as SoundPlayer | null,
    grid: null as SoundGrid | null,
    feetOffset: 24,
    tracks: new Map<number | string, Track>(),
    bounces: new Map<number | string, { vx: number; vy: number }>(),
    shafts: new Map<number | string, { until: number; player: SoundPlayer }>(),
    emitters: [] as Emitter[],
    lastFrame: 0,
    ambience: params.get('ambience') !== '0',
}

engine.setVolume(state.volume)

export const Sound = {
    unlock,
    applyTheme: () => engine.setTheme(activeTheme),
    getVolume: () => state.volume,
    setVolume,
    play: (id: SoundId, opts?: PlayOptions) => engine.play(id, opts),
    attach,
    setGrid,
    fire,
    dryFire,
    explode,
    impact,
    meleeHit,
    pain,
    death,
    pickup,
    itemRespawn,
    hit,
    kill,
    lead,
    matchStart: () => engine.play('matchStart'),
    matchEnd: () => engine.play('matchEnd'),
    teleport,
    jumpPad: (at: Point) => engine.play('jumpPad', { at }),
    splash: (at: Point, entering: boolean) =>
        engine.play(entering ? 'splashIn' : 'splashOut', { at }),
    lavaTouch: (at: Point) => engine.play('lavaSizzle', { at }),
    setUnderwater: (on: boolean) => engine.setUnderwater(on),
    setEmitters: (list: Emitter[]) => {
        state.emitters = list
    },
    frame,
    engine,
}

listenForGesture()
engine.prerender()

function unlock() {
    engine.unlock()
}

function attach(local: SoundPlayer, feetOffset: number) {
    state.local = local
    state.feetOffset = feetOffset
}

function setGrid(grid: SoundGrid | null) {
    state.grid = grid
    engine.setGrid(grid)
}

function fire(player: SoundPlayer | null | undefined, weaponId: number) {
    if (!player) return
    const id = FIRE[weaponId]
    if (!id) return
    const opts = from(player)
    if (weaponId === SHAFT) {
        const now = engine.context?.currentTime ?? 0
        const live = state.shafts.get(player.id)
        if (!live || live.until < now) engine.play('shaftStart', opts)
        state.shafts.set(player.id, { until: now + SHAFT_HOLD, player })
    } else {
        engine.play(id, opts)
    }
    if (weaponId === SHOTGUN) engine.play('shotgunRack', { ...opts, delay: RACK_DELAY })
    if (weaponId === RAIL) engine.play('railHum', { ...opts, delay: RAIL_HUM_DELAY })
    if (player.quadDamage) engine.play('powerFire', opts)
}

function dryFire(player: SoundPlayer) {
    engine.play('noAmmo', from(player))
}

function explode(kind: string, x: number, y: number) {
    const id = EXPLODE[kind]
    if (id) engine.play(id, { at: { x, y } })
}

function impact(x: number, y: number) {
    engine.play('ricochet', { at: { x, y } })
}

function meleeHit(player: SoundPlayer) {
    engine.play('meleeHit', from(player))
}

function pain(player: SoundPlayer | null | undefined, damage: number) {
    if (!player || damage < 1) return
    const id: SoundId =
        damage >= 75 ? 'pain100' : damage >= 45 ? 'pain75' : damage >= 20 ? 'pain50' : 'pain25'
    engine.play(id, from(player))
}

function death(player: SoundPlayer | null | undefined, gibbed: boolean | number) {
    if (!player) return
    const gib = typeof gibbed === 'number' ? gibbed >= GIB_DAMAGE : gibbed
    engine.play(gib ? 'gib' : 'death', from(player))
}

function pickup(itemType: string, at: Point, player?: SoundPlayer | null) {
    const id = PICKUP[itemType] ?? (itemType.startsWith('weapon') ? 'pickupWeapon' : null)
    if (!id) return
    const local = !!player && player === state.local
    engine.play(id, local ? { centred: true } : { at })
}

function itemRespawn(itemType: string, at: Point) {
    engine.play(BIG_ITEMS.has(itemType) ? 'itemRespawnBig' : 'itemRespawn', { at })
}

function hit(damage: number) {
    const rate = damage >= 75 ? 0.72 : damage >= 40 ? 0.86 : damage >= 15 ? 1 : 1.2
    engine.play('hit', { rate, gain: damage >= 40 ? 1 : 0.85 })
}

function kill() {
    engine.play('kill')
}

function lead(taken: boolean) {
    engine.play(taken ? 'leadTaken' : 'leadLost')
}

function teleport(from: Point, to: Point) {
    engine.play('teleportIn', { at: from })
    engine.play('teleportOut', { at: to, delay: 0.03 })
}

function frame(input: FrameInput) {
    if (!engine.running) return
    const local = state.local
    if (local) engine.setListener(local)
    const now = engine.context!.currentTime
    const dt = state.lastFrame ? Math.min(0.1, Math.max(0.001, now - state.lastFrame)) : 1 / 60
    state.lastFrame = now

    for (const player of input.players) trackPlayer(player, dt, input.tickMs)
    for (const id of [...state.tracks.keys()])
        if (!input.players.some((p) => p.id === id)) state.tracks.delete(id)

    for (const proj of input.projectiles) trackProjectile(proj)
    for (const id of [...state.bounces.keys()])
        if (!input.projectiles.some((p) => p.id === id && p.active !== false))
            state.bounces.delete(id)

    for (const [id, shaft] of state.shafts) {
        if (shaft.until >= now && !shaft.player.dead)
            engine.loop(`shaft:${id}`, 'shaftLoop', from(shaft.player))
        else state.shafts.delete(id)
    }

    state.emitters.forEach((e, i) => emit(e, i))
    if (state.ambience) engine.loop('ambience', 'ambience', { centred: true })

    for (const key of engine.sweep()) {
        if (!key.startsWith('shaft:')) continue
        const player = input.players.find((p) => `shaft:${p.id}` === key)
        if (player) engine.play('shaftStop', from(player))
    }
    engine.update()
}

function trackPlayer(player: SoundPlayer, dt: number, tickMs: number) {
    const grounded = isGrounded(player)
    const prev = state.tracks.get(player.id)
    if (!prev) {
        state.tracks.set(player.id, fresh(player, grounded))
        return
    }
    const local = player === state.local
    const dx = player.x - prev.x
    const vy = (player.y - prev.y) / dt
    const jumped = Math.hypot(dx, player.y - prev.y) > 96

    if (prev.dead && !player.dead) {
        engine.play('respawn', local ? { centred: true } : { at: { x: player.x, y: player.y } })
        state.tracks.set(player.id, fresh(player, grounded))
        return
    }
    if (!player.dead && !jumped) {
        if (grounded && Math.abs(dx / dt) > WALK_SPEED) {
            prev.stride += Math.abs(dx)
            if (prev.stride >= STRIDE) {
                prev.stride = 0
                engine.play('footstep', { ...from(player), gain: local ? 0.32 : 1 })
            }
        }
        if (prev.grounded && !grounded && vy < -JUMP_SPEED)
            engine.play('jump', { ...from(player), gain: local ? 0.6 : 1 })
        if (!prev.grounded && grounded && prev.vy > LAND_SPEED) {
            prev.stride = STRIDE * 0.5
            engine.play('land', {
                ...from(player),
                gain: Math.min(1, 0.35 + prev.vy / HARD_LANDING),
                rate: prev.vy > HARD_LANDING ? 0.85 : 1,
            })
        }
    }
    trackPower(player, prev, tickMs)
    if (local && prev.weapon !== player.currentWeapon && !player.dead)
        engine.play('weaponSwitch', { centred: true })

    prev.x = player.x
    prev.y = player.y
    prev.vy = vy
    prev.grounded = grounded
    prev.dead = player.dead
    prev.weapon = player.currentWeapon ?? -1
}

function trackPower(player: SoundPlayer, prev: Track, tickMs: number) {
    const quad = !!player.quadDamage && !player.dead
    if (quad) {
        engine.loop(`quad:${player.id}`, 'powerHum', from(player))
        const left = ((player.quadTimer ?? Infinity) * tickMs) / 1000
        if (!prev.warned && left <= POWER_WARN_SECONDS) {
            prev.warned = true
            engine.play('powerWarn', from(player))
        }
    } else if (prev.quad && !player.dead) {
        engine.play('powerEnd', from(player))
    }
    if (!quad) prev.warned = false
    prev.quad = quad
}

function trackProjectile(proj: SoundProjectile) {
    if (proj.active === false) return
    const fly = FLY[proj.type]
    const at = { x: proj.x, y: proj.y }
    if (fly) engine.loop(`proj:${proj.id}`, fly, { at })
    if (proj.type !== 'grenade') return
    const vx = proj.velocityX ?? 0
    const vy = proj.velocityY ?? 0
    const prev = state.bounces.get(proj.id)
    state.bounces.set(proj.id, { vx, vy })
    if (!prev) return
    const flippedY = prev.vy > 0.5 && vy < -0.1
    const flippedX = Math.sign(prev.vx) !== Math.sign(vx) && Math.abs(prev.vx) > 0.5
    const speed = Math.hypot(prev.vx, prev.vy) * 50
    if ((flippedY || flippedX) && speed > BOUNCE_SPEED)
        engine.play('grenadeBounce', { at, owner: proj.id, gain: Math.min(1, speed / 500) })
}

function emit(e: Emitter, i: number) {
    const listener = state.local ?? { x: 0, y: 0 }
    const key = `emit:${i}`
    if (e.kind === 'point') {
        engine.loop(key, e.id, { at: { x: e.x, y: e.y }, gain: e.gain })
    } else if (e.kind === 'line') {
        engine.loop(key, e.id, { at: nearestOnLine(e, listener), gain: e.gain })
    } else {
        const inside =
            listener.x >= e.x &&
            listener.x <= e.x + e.w &&
            listener.y >= e.y &&
            listener.y <= e.y + e.h
        engine.loop(key, e.id, {
            at: inside ? listener : clampToRect(e, listener),
            gain: e.gain,
        })
    }
}

function from(player: SoundPlayer): PlayOptions {
    if (player === state.local) return { centred: true, owner: player.id }
    return { at: () => ({ x: player.x, y: player.y }), owner: player.id }
}

function fresh(player: SoundPlayer, grounded: boolean): Track {
    return {
        x: player.x,
        y: player.y,
        vy: 0,
        grounded,
        stride: 0,
        dead: player.dead,
        quad: !!player.quadDamage,
        warned: false,
        weapon: player.currentWeapon ?? -1,
    }
}

function isGrounded(player: SoundPlayer) {
    const grid = state.grid
    if (!grid) return true
    const row = Math.floor((player.y + state.feetOffset + FEET_PROBE) / grid.tileH)
    for (const ox of [-FEET_SPREAD, 0, FEET_SPREAD]) {
        if (grid.solid(Math.floor((player.x + ox) / grid.tileW), row)) return true
    }
    return false
}

function nearestOnLine(e: Extract<Emitter, { kind: 'line' }>, p: Point): Point {
    const sx = e.x2 - e.x1
    const sy = e.y2 - e.y1
    const len = sx * sx + sy * sy || 1
    const t = Math.max(0, Math.min(1, ((p.x - e.x1) * sx + (p.y - e.y1) * sy) / len))
    return { x: e.x1 + sx * t, y: e.y1 + sy * t }
}

function clampToRect(e: Extract<Emitter, { kind: 'zone' }>, p: Point): Point {
    return {
        x: Math.max(e.x, Math.min(e.x + e.w, p.x)),
        y: Math.max(e.y, Math.min(e.y + e.h, p.y)),
    }
}

function setVolume(value: number) {
    state.volume = Math.max(0, Math.min(1, Math.round(value * 10) / 10))
    localStorage.setItem(VOLUME_KEY, String(state.volume))
    engine.setVolume(state.volume)
    return state.volume
}

function readVolume() {
    const v = Number.parseFloat(localStorage.getItem(VOLUME_KEY) ?? '')
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : DEFAULT_VOLUME
}

function listenForGesture() {
    const go = () => unlock()
    for (const type of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'])
        window.addEventListener(type, go, { capture: true, passive: true })
}
