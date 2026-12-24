import { Sound } from '../audio/sound'
import { Physics, PhysicsConstants } from '../game/physics'
import type { Player } from '../game/player'
import { Projectiles } from '../game/projectiles'
import type { Replay } from '../game/replay'
import { Render } from '../render'
import { getView, setShot } from '../render/camera'
import { resetClock, setClock } from '../render/clock'
import { createSimEvents, type SimEvents } from './simEvents'

const MAX_FRAME_MS = 50
const HOLD_MS = 500
const SLOWEST = 0.2
const CLOSEST = 2.7
const FOLLOW_MS = 260
const FRAME_X = 190
const FRAME_Y = 120
const WIDEST = 1.15
const CAPTION_HEIGHT = 150

interface ReplayScreenOptions {
    localPlayer: Player
    onLeave(): void
}

export type ReplayScreen = ReturnType<typeof createReplayScreen>

export function createReplayScreen({ localPlayer, onLeave }: ReplayScreenOptions) {
    const state = {
        replay: null as Replay | null,
        events: null as SimEvents | null,
        onEnd: () => {},
        last: 0,
        clock: 0.5,
        behind: 0.5,
        held: 0.5,
        phase: 'playing' as 'playing' | 'holding' | 'over',
    }
    const focus = { x: 0.5, y: 0.5, zoom: 1.25, below: CAPTION_HEIGHT }
    const clock = () => state.clock

    return {
        get active() {
            return state.replay !== null
        },
        play(replay: Replay, onEnd: () => void) {
            void Render.wipe(() => start(replay, onEnd))
        },
        stop() {
            if (state.replay) void Render.wipe(leave)
        },
        frame,
    }

    function start(replay: Replay, onEnd: () => void) {
        replay.rewind()
        state.replay = replay
        state.onEnd = onEnd
        state.last = state.behind = state.held = 0
        state.clock = performance.now()
        state.phase = 'playing'
        state.events = createSimEvents({
            getPlayers: () => replay.cast,
            localPlayer: replay.attacker,
            announceKill: () => {
                Sound.kill()
                Render.cheer(1)
            },
        })
        focus.x = replay.attacker.x
        focus.y = replay.attacker.y
        focus.zoom = 1.25
        clearStage()
        setClock(clock)
        Sound.attach(replay.attacker, PhysicsConstants.PLAYER_HALF_H)
        Render.setHudVisible(false)
        document.body.classList.add('watching')
        state.events.read(replay.rows)
        frame(performance.now())
    }

    function leave() {
        if (!state.replay) return
        state.replay = null
        resetClock()
        setShot(null)
        clearStage()
        Sound.attach(localPlayer, PhysicsConstants.PLAYER_HALF_H)
        document.body.classList.remove('watching')
        onLeave()
    }

    function clearStage() {
        Projectiles.clear()
        Render.forgetRigs()
    }

    function frame(timestamp: number) {
        const { replay } = state
        if (!replay) return
        const elapsed = state.last ? Math.min(MAX_FRAME_MS, timestamp - state.last) : 0
        state.last = timestamp
        const speed = state.phase === 'playing' ? speedAt(replay.ticksToFrag()) : 0
        state.clock += elapsed * Math.max(speed, 0.04)
        state.behind += elapsed * speed
        const tickMs = Physics.getTickMs()
        while (state.behind >= tickMs && state.phase === 'playing') {
            state.behind -= tickMs
            if (replay.step()) state.events!.read(replay.rows)
            else state.phase = 'holding'
        }
        Physics.setAlpha(state.phase === 'playing' ? state.behind / tickMs : 1)
        aimCamera(replay, elapsed)
        Render.renderGame(replay.attacker, replay.others)
        Sound.frame(replay.cast, Projectiles.getAll(), tickMs)
        if (state.phase !== 'holding') return
        state.held += elapsed
        if (state.held < HOLD_MS) return
        state.phase = 'over'
        state.onEnd()
    }

    function aimCamera({ attacker, victim, ticksToFrag }: Replay, elapsed: number) {
        const close = ease((40 - ticksToFrag()) / 46)
        const spread = 1 - close * 0.55
        const width = Math.abs(attacker.x - victim.x) * spread + FRAME_X
        const height = Math.abs(attacker.y - victim.y) * spread + FRAME_Y
        const fit =
            Math.min(innerWidth / width, (innerHeight - CAPTION_HEIGHT) / height) / getView().scale
        const zoom = Math.min(CLOSEST, Math.max(WIDEST, fit))
        const lean = (0.5 + close * 0.32) * Math.min(1, (fit / WIDEST) ** 2)
        const k = 1 - Math.exp(-elapsed / FOLLOW_MS)
        focus.x += (attacker.x + (victim.x - attacker.x) * lean - focus.x) * k
        focus.y += (attacker.y + (victim.y - attacker.y) * lean - focus.y) * k
        focus.zoom += (zoom - focus.zoom) * k
        setShot(focus)
    }
}

function speedAt(ticksToFrag: number) {
    if (ticksToFrag > 26) return 1
    if (ticksToFrag > 12) return 1 - ease((26 - ticksToFrag) / 14) * (1 - SLOWEST)
    if (ticksToFrag > -9) return SLOWEST
    return SLOWEST + ease((-9 - ticksToFrag) / 14) * (1 - SLOWEST)
}

function ease(t: number) {
    const u = Math.min(1, Math.max(0, t))
    return u * u * (3 - 2 * u)
}
