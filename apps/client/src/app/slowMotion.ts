import { Match } from '../game/match'

const SLOW_MO_MS = 1800
const SLOW_MO_EASE_MS = 600
const SLOW_MO_SCALE = 0.25

const slowMo = { last: 0, time: 0, until: 0 }

export function watchFinalFrag(isOnline: () => boolean) {
    let phase = Match.state.phase
    Match.onChange(() => {
        const next = Match.state.phase
        const finished = next === 'ended' && (phase === 'live' || phase === 'overtime')
        if (finished && !isOnline() && !Match.state.winner?.draw) {
            slowMo.until = performance.now() + SLOW_MO_MS
        }
        phase = next
    })
}

export function slowMotionTime(timestamp: number) {
    if (!slowMo.last) slowMo.time = timestamp
    const dt = slowMo.last ? timestamp - slowMo.last : 0
    slowMo.last = timestamp
    const left = slowMo.until - timestamp
    const scale =
        left <= 0
            ? 1
            : left > SLOW_MO_EASE_MS
              ? SLOW_MO_SCALE
              : 1 - (1 - SLOW_MO_SCALE) * (left / SLOW_MO_EASE_MS)
    slowMo.time += dt * scale
    return slowMo.time
}
