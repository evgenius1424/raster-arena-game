import { activeTheme } from '../themes/active'
import type { SoundId } from '../themes/types'
import { hypot } from '../core/math'
import { createEngine, type PlayOptions } from './engine'
import type { Point, SoundGrid } from './spatial'
import { localStore } from '../core/storage'

interface Pool extends Point {
    width: number
    height: number
}

interface SoundTerrain {
    pools: Pool[]
    entrances: Point[]
}

interface TerrainCue {
    type: 'launch' | 'teleport' | 'burn'
    player: SoundPlayer
    from?: Point
}

interface SoundPlayer {
    id: number
    x: number
    y: number
    dead: boolean
    currentWeapon?: number
    boosted?: boolean
    boostTimer?: number
}

interface SoundProjectile {
    id: number
    type: string
    x: number
    y: number
    velocityX?: number
    velocityY?: number
    active?: boolean
}

const VOLUME_KEY = 'volume'
const DEFAULT_VOLUME = 0.7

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
    boost: 'pickupBoost',
}
const BIG_ITEMS = new Set(['health100', 'armor100', 'boost'])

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
const BOOST_WARN_SECONDS = 3
const BOUNCE_SPEED = 60
const GIB_DAMAGE = 60
const CHAIN_SECONDS = 5
const CHAIN_STEPS = [0, 2, 4, 7, 9, 12]

interface Track {
    x: number
    y: number
    vy: number
    id: number
    seenAt: number
    grounded: boolean
    stride: number
    dead: boolean
    boosted: boolean
    warned: boolean
    weapon: number
}

interface Bounce {
    id: number
    seenAt: number
    vx: number
    vy: number
}

interface Shaft {
    until: number
    player: SoundPlayer
}

const engine = createEngine(activeTheme)

const state = {
    volume: readVolume(),
    local: null as SoundPlayer | null,
    grid: null as SoundGrid | null,
    pools: [] as { pool: Pool; shore: Point }[],
    entrances: [] as Point[],
    feetOffset: 24,
    tracks: [] as Track[],
    bounces: [] as Bounce[],
    shafts: [] as Shaft[],
    players: [] as SoundPlayer[],
    lastFrame: 0,
    lastKill: -Infinity,
    chain: 0,
    ambience: new URLSearchParams(location.search).get('ambience') !== '0',
}

engine.setVolume(state.volume)

export const Sound = {
    prepare: () => engine.prepare(),
    unlock,
    applyTheme: () => engine.setTheme(activeTheme),
    getVolume: () => state.volume,
    setVolume,
    setMuted: (muted: boolean) => engine.setMuted(muted),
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
    terrain: terrainCue,
    matchStart: () => engine.play('matchStart'),
    matchEnd: () => engine.play('matchEnd'),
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
    state.tracks.length = 0
}

function setGrid(grid: SoundGrid | null, terrain: SoundTerrain | null = null) {
    state.grid = grid
    state.pools = terrain?.pools.map((pool) => ({ pool, shore: { x: pool.x, y: pool.y } })) ?? []
    state.entrances = terrain?.entrances ?? []
    engine.setGrid(grid)
}

function fire(player: SoundPlayer | null | undefined, weaponId: number) {
    if (!player) return
    const id = FIRE[weaponId]
    if (!id) return
    const opts = from(player)
    if (weaponId === SHAFT) {
        const now = engine.context?.currentTime ?? 0
        const shaft = shaftOf(player)
        if (shaft.until < now) engine.play('shaftStart', opts)
        shaft.until = now + SHAFT_HOLD
    } else {
        engine.play(id, opts)
    }
    if (weaponId === SHOTGUN) engine.play('shotgunRack', { ...opts, delay: RACK_DELAY })
    if (weaponId === RAIL) engine.play('railHum', { ...opts, delay: RAIL_HUM_DELAY })
    if (player.boosted) engine.play('boostFire', opts)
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
    const now = engine.context?.currentTime ?? 0
    const quick = now - state.lastKill < CHAIN_SECONDS
    state.chain = quick ? Math.min(state.chain + 1, CHAIN_STEPS.length - 1) : 0
    state.lastKill = now
    engine.play('kill', { rate: 2 ** (CHAIN_STEPS[state.chain]! / 12) })
}

function lead(taken: boolean) {
    engine.play(taken ? 'leadTaken' : 'leadLost')
}

function terrainCue({ type, player, from: entrance }: TerrainCue) {
    if (type === 'launch') engine.play('jumpPad', from(player))
    else if (type === 'burn') engine.play('lavaSizzle', from(player))
    else {
        if (player !== state.local && entrance) engine.play('teleportIn', { at: entrance })
        engine.play('teleportOut', from(player))
    }
}

function frame(players: SoundPlayer[], projectiles: SoundProjectile[], tickMs: number) {
    if (!engine.running) return
    const { local, tracks, bounces } = state
    if (local) engine.setListener(local)
    const now = engine.context!.currentTime
    const dt = state.lastFrame ? Math.min(0.1, Math.max(0.001, now - state.lastFrame)) : 1 / 60
    state.lastFrame = now
    state.players = players

    for (let i = 0; i < players.length; i++) trackPlayer(players[i]!, dt, tickMs, now)
    dropUnseen(tracks, now)
    for (let i = 0; i < projectiles.length; i++) trackProjectile(projectiles[i]!, now)
    dropUnseen(bounces, now)

    for (let i = state.shafts.length - 1; i >= 0; i--) {
        const { until, player } = state.shafts[i]!
        if (until >= now && !player.dead) engine.loop('shaftLoop', player.id, earshot(player))
        else state.shafts.splice(i, 1)
    }

    if (local) loopTerrain(local)
    if (state.ambience) engine.playAmbience()

    engine.sweep(onLoopStop)
    engine.update()
}

function onLoopStop(id: SoundId, owner: number) {
    if (id !== 'shaftLoop') return
    for (const player of state.players)
        if (player.id === owner) return engine.play('shaftStop', from(player))
}

function trackPlayer(player: SoundPlayer, dt: number, tickMs: number, now: number) {
    const grounded = isGrounded(player)
    const prev = byId(state.tracks, player.id)
    if (!prev) {
        state.tracks.push(newTrack(player, grounded, now))
        return
    }
    prev.seenAt = now
    const local = player === state.local
    const dx = player.x - prev.x
    const vy = (player.y - prev.y) / dt
    const jumped = hypot(dx, player.y - prev.y) > 96

    if (prev.dead && !player.dead) {
        engine.play('respawn', local ? { centred: true } : { at: { x: player.x, y: player.y } })
        Object.assign(prev, newTrack(player, grounded, now))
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
    trackBoost(player, prev, tickMs)
    if (local && prev.weapon !== player.currentWeapon && !player.dead)
        engine.play('weaponSwitch', { centred: true })

    prev.x = player.x
    prev.y = player.y
    prev.vy = vy
    prev.grounded = grounded
    prev.dead = player.dead
    prev.weapon = player.currentWeapon ?? -1
}

function loopTerrain(listener: Point) {
    const { pools, entrances } = state
    for (let i = 0; i < pools.length; i++) {
        const { pool, shore } = pools[i]!
        shore.x = Math.max(pool.x, Math.min(pool.x + pool.width, listener.x))
        engine.loop('lavaLoop', i, shore)
    }
    for (let i = 0; i < entrances.length; i++) engine.loop('teleportHum', i, entrances[i])
}

function trackBoost(player: SoundPlayer, prev: Track, tickMs: number) {
    const boosted = !!player.boosted && !player.dead
    if (boosted) {
        engine.loop('boostHum', player.id, earshot(player))
        const left = ((player.boostTimer ?? Infinity) * tickMs) / 1000
        if (!prev.warned && left <= BOOST_WARN_SECONDS) {
            prev.warned = true
            engine.play('boostWarn', from(player))
        }
    } else if (prev.boosted && !player.dead) {
        engine.play('boostEnd', from(player))
    }
    if (!boosted) prev.warned = false
    prev.boosted = boosted
}

function trackProjectile(proj: SoundProjectile, now: number) {
    if (proj.active === false) return
    const fly = FLY[proj.type]
    if (fly) engine.loop(fly, proj.id, proj)
    if (proj.type !== 'grenade') return
    const vx = proj.velocityX ?? 0
    const vy = proj.velocityY ?? 0
    const prev = byId(state.bounces, proj.id)
    if (!prev) {
        state.bounces.push({ id: proj.id, seenAt: now, vx, vy })
        return
    }
    const flippedY = prev.vy > 0.5 && vy < -0.1
    const flippedX = Math.sign(prev.vx) !== Math.sign(vx) && Math.abs(prev.vx) > 0.5
    const speed = hypot(prev.vx, prev.vy) * 50
    prev.seenAt = now
    prev.vx = vx
    prev.vy = vy
    if ((!flippedY && !flippedX) || speed <= BOUNCE_SPEED) return
    const at = { x: proj.x, y: proj.y }
    engine.play('grenadeBounce', { at, owner: proj.id, gain: Math.min(1, speed / 500) })
}

function from(player: SoundPlayer): PlayOptions {
    if (player === state.local) return { centred: true, owner: player.id }
    return { at: player, owner: player.id }
}

function earshot(player: SoundPlayer) {
    return player === state.local ? null : player
}

function shaftOf(player: SoundPlayer) {
    for (const shaft of state.shafts) if (shaft.player.id === player.id) return shaft
    const shaft = { until: -Infinity, player }
    state.shafts.push(shaft)
    return shaft
}

function byId<T extends { id: number }>(list: T[], id: number) {
    for (let i = 0; i < list.length; i++) if (list[i]!.id === id) return list[i]!
    return null
}

function dropUnseen(list: { seenAt: number }[], now: number) {
    for (let i = list.length - 1; i >= 0; i--) if (list[i]!.seenAt !== now) list.splice(i, 1)
}

function newTrack(player: SoundPlayer, grounded: boolean, now: number): Track {
    return {
        id: player.id,
        seenAt: now,
        x: player.x,
        y: player.y,
        vy: 0,
        grounded,
        stride: 0,
        dead: player.dead,
        boosted: !!player.boosted,
        warned: false,
        weapon: player.currentWeapon ?? -1,
    }
}

function isGrounded(player: SoundPlayer) {
    const grid = state.grid
    if (!grid) return true
    const row = Math.floor((player.y + state.feetOffset + FEET_PROBE) / grid.tileH)
    const { x } = player
    return (
        grid.solid(Math.floor((x - FEET_SPREAD) / grid.tileW), row) ||
        grid.solid(Math.floor(x / grid.tileW), row) ||
        grid.solid(Math.floor((x + FEET_SPREAD) / grid.tileW), row)
    )
}

function setVolume(value: number) {
    state.volume = Math.max(0, Math.min(1, Math.round(value * 10) / 10))
    localStore.setItem(VOLUME_KEY, String(state.volume))
    engine.setVolume(state.volume)
    return state.volume
}

function readVolume() {
    const v = Number.parseFloat(localStore.getItem(VOLUME_KEY) ?? '')
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : DEFAULT_VOLUME
}

function listenForGesture() {
    const go = () => unlock()
    for (const type of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'keydown'])
        window.addEventListener(type, go, { capture: true, passive: true })
}
