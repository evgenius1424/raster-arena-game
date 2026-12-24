import { applyExtrapolatedState, applyInterpolatedState } from './playerState'
import { playbackTime } from './tickStream'
import {
    DEFAULT_TUNING_PROFILE,
    adaptTuning,
    chooseProfile,
    tuningFor,
    type LinkHealth,
    type TuningProfile,
} from './tuning'
import type { Player } from '../game/player'
import type { PlayerSnapshot, ServerMessageOf, Snapshot } from './protocol'

const SNAPSHOT_INTERVAL_MS = 40
const SNAPSHOT_INTERVAL_MIN_MS = 12
const SNAPSHOT_INTERVAL_MAX_MS = 80
const SNAPSHOT_BUFFER_MAX = 90
const DEFAULT_RTT_MS = 80
const DEFAULT_JITTER_MS = 5
const TUNE_INTERVAL_MS = 1000
const CLOCK_BLEND = 0.12
const JITTER_BLEND = 0.2

interface BufferedSnapshot {
    tick: number
    serverTimeMs: number
    receivedAt: number
    players: Map<number, PlayerSnapshot>
}

export class Playback {
    profile: TuningProfile = DEFAULT_TUNING_PROFILE
    tuning = tuningFor(DEFAULT_TUNING_PROFILE)
    autoTune = true
    buffer!: BufferedSnapshot[]
    staleSnapshots!: number
    extrapolationMs!: number
    renderServerTimeMs!: number
    private lastTick!: number
    private snapshotIntervalMs!: number
    private clockOffsetMs!: number
    private clockReady!: boolean
    private rttMs!: number
    private jitterMs!: number
    private interpDelayMs!: number
    private underrunBoostMs!: number
    private lastAppliedAt!: number | null
    private lastTunedAt!: number

    constructor() {
        this.reset()
    }

    reset() {
        this.buffer = []
        this.lastTick = 0
        this.staleSnapshots = 0
        this.snapshotIntervalMs = SNAPSHOT_INTERVAL_MS
        this.clockOffsetMs = 0
        this.clockReady = false
        this.rttMs = DEFAULT_RTT_MS
        this.jitterMs = DEFAULT_JITTER_MS
        this.interpDelayMs = this.tuning.interpMinMs
        this.underrunBoostMs = 0
        this.extrapolationMs = 0
        this.renderServerTimeMs = 0
        this.lastAppliedAt = null
        this.lastTunedAt = -Infinity
    }

    stats() {
        return {
            rttMs: this.rttMs,
            jitterMs: this.jitterMs,
            clockOffsetMs: this.clockOffsetMs,
            interpDelayMs: this.interpDelayMs,
            snapshotBufferDepth: this.buffer.length,
            latestSnapshotTick: this.lastTick,
            renderServerTimeMs: this.renderServerTimeMs,
            extrapolationMs: this.extrapolationMs,
            underrunBoostMs: this.underrunBoostMs,
            staleSnapshots: this.staleSnapshots,
            tuningProfile: this.profile,
            autoTune: this.autoTune,
        }
    }

    setAutoTune(enabled: boolean) {
        this.autoTune = enabled
        this.lastTunedAt = -Infinity
    }

    setProfile(profile: TuningProfile) {
        this.profile = profile
        this.tuning = tuningFor(profile)
    }

    tune(now: number, health: Pick<LinkHealth, 'unackedInputs' | 'correctionErrorUnits'>) {
        if (!this.autoTune || now - this.lastTunedAt < TUNE_INTERVAL_MS) return
        this.lastTunedAt = now
        const link = { ...this.stats(), ...health }
        this.profile = chooseProfile(link)
        this.tuning = adaptTuning(this.tuning, this.profile, link)
    }

    insert(snapshot: Snapshot, tickMillis: number) {
        const { tick } = snapshot
        if (!Number.isFinite(tick) || tick < 0) return
        const sentAt = snapshot.server_time_ms
        const serverTimeMs = Number.isFinite(sentAt) ? sentAt : tick * tickMillis
        if (tick <= this.lastTick) this.staleSnapshots++
        this.lastTick = Math.max(this.lastTick, tick)
        this.trackInterval(serverTimeMs)

        const entry = {
            tick,
            serverTimeMs,
            receivedAt: performance.now(),
            players: new Map(snapshot.players.map((p) => [p.id, p])),
        }
        const index = firstAtOrAfter(this.buffer, tick)
        const replaces = this.buffer[index]?.tick === tick
        this.buffer.splice(index, replaces ? 1 : 0, entry)
        if (this.buffer.length > SNAPSHOT_BUFFER_MAX) this.buffer.shift()
    }

    handlePong(msg: Omit<ServerMessageOf<'pong'>, 'type'>, now = performance.now()) {
        const { client_time_ms: clientSentAt, server_time_ms: serverTimeMs } = msg
        if (!Number.isFinite(clientSentAt) || !Number.isFinite(serverTimeMs)) return

        const rtt = Math.max(0, now - clientSentAt)
        const offset = serverTimeMs - (clientSentAt + rtt * 0.5)
        if (this.clockReady) {
            this.rttMs += (rtt - this.rttMs) * CLOCK_BLEND
            this.clockOffsetMs += (offset - this.clockOffsetMs) * CLOCK_BLEND
        } else {
            this.rttMs = rtt
            this.clockOffsetMs = offset
            this.clockReady = true
        }
        this.jitterMs += (Math.abs(rtt - this.rttMs) - this.jitterMs) * JITTER_BLEND
    }

    apply(now: number, players: Map<number, Player>, tickMillis: number) {
        const latest = this.buffer.at(-1)
        if (!latest) return

        const serverNow = this.clockReady
            ? now + this.clockOffsetMs
            : latest.serverTimeMs + (now - latest.receivedAt)
        const target = playbackTime(
            serverNow - this.updateInterpDelay(),
            this.renderServerTimeMs,
            this.lastAppliedAt === null ? Infinity : now - this.lastAppliedAt,
        )
        this.lastAppliedAt = now
        this.renderServerTimeMs = target

        const ahead = Math.max(0, target - latest.serverTimeMs)
        this.extrapolationMs = Math.min(ahead, this.tuning.maxExtrapolationMs)
        this.updateUnderrunBoost(ahead)

        const next = this.buffer.findIndex((snapshot) => snapshot.serverTimeMs > target)
        const newer = next < 0 ? latest : this.buffer[next]
        const older = next < 0 ? latest : (this.buffer[next - 1] ?? newer)
        const span = Math.max(1, newer.serverTimeMs - older.serverTimeMs)
        const t = Math.min(1, Math.max(0, (target - older.serverTimeMs) / span))

        for (const [id, player] of players) {
            const from = older.players.get(id)
            const to = newer.players.get(id) ?? from
            if (!from || !to) continue
            if (ahead > 0) applyExtrapolatedState(player, from, this.extrapolationMs, tickMillis)
            else applyInterpolatedState(player, from, to, t)
        }
    }

    trackInterval(serverTimeMs: number) {
        const previous = this.buffer.at(-1)
        const sample = previous ? serverTimeMs - previous.serverTimeMs : 0
        if (sample <= 0) return
        const interval = clamp(sample, SNAPSHOT_INTERVAL_MIN_MS, SNAPSHOT_INTERVAL_MAX_MS)
        this.snapshotIntervalMs += (interval - this.snapshotIntervalMs) * 0.15
    }

    updateInterpDelay() {
        const { tuning } = this
        const delay =
            this.snapshotIntervalMs * tuning.interpBaseSnapshots +
            this.rttMs * tuning.interpRttFactor +
            this.jitterMs * tuning.interpJitterFactor +
            this.underrunBoostMs
        this.interpDelayMs = clamp(delay, tuning.interpMinMs, tuning.interpMaxMs)
        return this.interpDelayMs
    }

    updateUnderrunBoost(ahead: number) {
        const { tuning } = this
        if (ahead > 0.1) {
            const boosted = this.underrunBoostMs + ahead * tuning.interpUnderrunGain
            this.underrunBoostMs = Math.min(boosted, tuning.interpUnderrunBoostMaxMs)
            return
        }
        this.underrunBoostMs *= tuning.interpUnderrunDecay
        if (this.underrunBoostMs < 0.05) this.underrunBoostMs = 0
    }
}

function firstAtOrAfter(buffer: BufferedSnapshot[], tick: number) {
    let lo = 0
    let hi = buffer.length
    while (lo < hi) {
        const mid = (lo + hi) >>> 1
        if (buffer[mid].tick < tick) lo = mid + 1
        else hi = mid
    }
    return lo
}

function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(max, value))
}
