import { Match } from '../game/match'
import { Physics } from '../game/physics'
import type { Player } from '../game/player'
import { Projectiles } from '../game/projectiles'
import type { Sim } from '../game/sim'
import { Render } from '../render'
import { getView, setShot } from '../render/camera'
import { setClock } from '../render/clock'
import { activeTheme } from '../themes/active'

const BEFORE_TICKS = 130
const AFTER_TICKS = 34
const HEADER_BYTES = 6
const REWIND_MS = 620
const HANDOVER_MS = 900
const TAKE_BACK_TICKS = 85

type Mode = 'off' | 'play' | 'rewind' | 'hand over'

export interface Clip {
    kill: number
    attacker: number
    victim: number
    bytes: Uint8Array<ArrayBuffer>
}

interface Pose {
    x: number
    y: number
    aim: number
    left: boolean
    dead: boolean
    weapon: number
    ground: boolean
    crouch: boolean
}

interface ReplayOptions {
    sim: Sim
    players(): Player[]
    onRestore(): void
}

export type Replay = ReturnType<typeof createReplay>

export function createReplay({ sim, players, onRestore }: ReplayOptions) {
    const state = {
        mode: 'off' as Mode,
        clip: null as Clip | null,
        tick: 0,
        last: 0,
        clock: performance.now(),
        time: 0,
        since: 0,
        poses: [] as Pose[][],
        focus: { x: 0, y: 0, zoom: 1 },
        pending: null as { at: number; attacker: number; victim: number } | null,
        ticks: 0,
        listeners: new Set<(mode: Mode) => void>(),
    }
    setClock(() => state.clock)

    return {
        get tick() {
            return state.tick
        },
        get mode() {
            return state.mode
        },
        get clip() {
            return state.clip
        },
        noteKill(attacker: number, victim: number) {
            if (state.mode === 'off') state.pending = { at: state.ticks, attacker, victim }
        },
        // Returns a clip once enough has happened after the last kill.
        recorded(): Clip | null {
            state.ticks++
            const kill = state.pending
            if (!kill || state.ticks - kill.at < AFTER_TICKS) return null
            state.pending = null
            const bytes = sim.cut(BEFORE_TICKS + AFTER_TICKS)
            return { ...kill, kill: sim.clipTicks(bytes) - AFTER_TICKS, bytes }
        },
        play(clip: Clip) {
            state.clip = clip
            state.poses = []
            restart('play')
        },
        stepIn() {
            if (state.mode !== 'play') return
            setMode('rewind')
        },
        onMode: (fn: (mode: Mode) => void) => state.listeners.add(fn),
        // Turns real time into game time and moves the camera. Returns ticks to run.
        frame(timestamp: number, step: () => void) {
            const dt = state.last ? Math.min(50, timestamp - state.last) : 0
            state.last = timestamp
            if (state.mode === 'rewind') return rewind(dt)
            const speed = speedNow()
            state.clock += dt * speed
            state.time += dt * speed
            state.since += dt
            const ticks = Physics.consumeTicks(state.time)
            for (let i = 0; i < ticks; i++) {
                step()
                if (state.mode === 'play') {
                    state.tick++
                    state.poses.push(players().map(poseOf))
                }
            }
            aimCamera(dt)
            if (state.mode === 'hand over' && state.since > HANDOVER_MS) {
                setShot(null)
                setMode('off')
            }
        },
    }

    function setMode(mode: Mode) {
        state.mode = mode
        state.since = 0
        for (const fn of state.listeners) fn(mode)
    }

    function restart(mode: Mode) {
        sim.play(state.clip!.bytes)
        state.tick = 0
        refreshScene()
        setMode(mode)
        const { attacker } = state.clip!
        const from = find(attacker)
        if (from) state.focus = { x: from.x, y: from.y, zoom: 1.25 }
    }

    function refreshScene() {
        Projectiles.clear()
        for (const player of players()) Render.cleanupBotSprite(player.id)
        onRestore()
    }

    function speedNow() {
        if (state.mode === 'hand over') return ease(state.since / HANDOVER_MS) * 0.85 + 0.15
        if (state.mode !== 'play') return 1
        const left = sim.ticksLeft()
        if (left === 0) return 0.04
        const away = state.clip!.kill - state.tick
        if (away > 26) return 1
        if (away > 12) return 1 - ease((26 - away) / 14) * 0.8
        if (away > -14) return 0.2
        return 0.2 + ease((-14 - away) / 20) * 0.5
    }

    function rewind(dt: number) {
        const all = state.poses.length
        const from = all - 1
        const to = handoverTick()
        state.since += dt
        state.clock += dt
        const u = Math.min(1, state.since / REWIND_MS)
        const at = from + (to - from) * ease(u)
        const low = Math.max(0, Math.floor(at))
        const high = Math.min(from, low + 1)
        players().forEach((player, i) =>
            pose(player, state.poses[low][i], state.poses[high][i], at - low),
        )
        Projectiles.clear()
        aimCamera(dt)
        if (u < 1) return
        sim.play(state.clip!.bytes)
        for (let i = 0; i < to; i++) sim.step()
        sim.stopReplay()
        refreshScene()
        state.time += Physics.getTickMs()
        Physics.consumeTicks(state.time)
        setMode('hand over')
    }

    function aimCamera(dt: number) {
        const attacker = find(state.clip!.attacker)
        const victim = find(state.clip!.victim)
        if (!attacker || !victim) return
        const away = state.clip!.kill - state.tick
        const close = state.mode === 'play' ? ease((40 - away) / 46) : 0
        const mix = 0.5 + close * 0.32
        const spanX = Math.abs(attacker.x - victim.x) * (1 - close * 0.55) + 190
        const spanY = Math.abs(attacker.y - victim.y) * (1 - close * 0.55) + 120
        const fit = Math.min(innerWidth / spanX, innerHeight / spanY) / getView().scale
        const pulled = state.mode === 'hand over' ? ease(state.since / HANDOVER_MS) : 0
        const zoom = 1 + (Math.min(2.7, Math.max(1.15, fit)) - 1) * (1 - pulled)
        const x = attacker.x + (victim.x - attacker.x) * mix
        const y = attacker.y + (victim.y - attacker.y) * mix
        const k = 1 - Math.exp(-dt / (state.mode === 'play' ? 260 : 170))
        const { focus } = state
        focus.x += (x - focus.x) * k
        focus.y += (y - focus.y) * k
        focus.zoom += (zoom - focus.zoom) * k
        setShot(focus)
    }

    function handoverTick() {
        const index = players().findIndex((player) => player.id === state.clip!.attacker)
        let tick = Math.max(0, Math.min(state.poses.length - 1, state.clip!.kill - TAKE_BACK_TICKS))
        while (tick < state.clip!.kill && state.poses[tick]?.[index].dead) tick++
        return tick
    }

    function find(id: number) {
        return players().find((player) => player.id === id)
    }
}

export async function clipUrl(clip: Clip) {
    const header = new Uint8Array(HEADER_BYTES)
    const view = new DataView(header.buffer)
    view.setUint16(0, clip.kill, true)
    view.setUint16(2, clip.attacker, true)
    view.setUint16(4, clip.victim, true)
    const packed = await pipe([header, clip.bytes], new CompressionStream('deflate-raw'))
    const map = new URLSearchParams(location.search).get('mapfile') ?? 'crucible'
    return `${location.origin}/?theme=${activeTheme.id}&mapfile=${map}#clip=${toBase64(packed)}`
}

export async function readClip(): Promise<Clip | null> {
    const text = new URLSearchParams(location.hash.slice(1)).get('clip')
    if (!text) return null
    const all = await pipe([fromBase64(text)], new DecompressionStream('deflate-raw'))
    const view = new DataView(all.buffer)
    return {
        kill: view.getUint16(0, true),
        attacker: view.getUint16(2, true),
        victim: view.getUint16(4, true),
        bytes: all.slice(HEADER_BYTES),
    }
}

export function clipPlayers(clip: Clip) {
    const view = new DataView(clip.bytes.buffer)
    const others: number[] = []
    let count = -1
    for (let at = 0; at < clip.bytes.length; at += 2 + view.getUint16(at, true)) count++
    for (let id = 1; id <= count; id++) if (id !== clip.attacker) others.push(id)
    return [clip.attacker, ...others]
}

export function matchNames({ attacker, victim }: Clip) {
    return { attacker: Match.nameOf(attacker), victim: Match.nameOf(victim) }
}

function poseOf(player: Player): Pose {
    return {
        x: player.x,
        y: player.y,
        aim: player.aimAngle,
        left: player.facingLeft,
        dead: player.dead,
        weapon: player.currentWeapon,
        ground: player.isOnGround(),
        crouch: player.crouch,
    }
}

function pose(player: Player, a: Pose, b: Pose, t: number) {
    const near = Math.hypot(a.x - b.x, a.y - b.y) < 60
    player.x = player.prevX = near ? a.x + (b.x - a.x) * t : a.x
    player.y = player.prevY = near ? a.y + (b.y - a.y) * t : a.y
    player.velocityX = near ? a.x - b.x : 0
    player.velocityY = near ? a.y - b.y : 0
    player.aimAngle = player.prevAimAngle = a.aim
    player.facingLeft = a.left
    player.dead = a.dead
    player.currentWeapon = a.weapon
    player.cacheOnGround = a.ground
    player.crouch = a.crouch
}

function ease(t: number) {
    const u = Math.min(1, Math.max(0, t))
    return u * u * (3 - 2 * u)
}

async function pipe(
    parts: Uint8Array<ArrayBuffer>[],
    through: CompressionStream | DecompressionStream,
) {
    const stream = new Blob(parts).stream().pipeThrough(through)
    return new Uint8Array(await new Response(stream).arrayBuffer())
}

function toBase64(bytes: Uint8Array) {
    return btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '')
}

function fromBase64(text: string) {
    const raw = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
    return Uint8Array.from(raw, (char) => char.charCodeAt(0))
}
