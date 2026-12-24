import type { InputMessage } from './protocol'

export interface QueuedInput {
    seq: number
    input: InputMessage
}

export function inputTicks(after: number, input: InputMessage, ticks: number) {
    const batch: QueuedInput[] = []
    for (let i = 1; i <= ticks; i++) {
        batch.push({ seq: after + i, input })
        if (i === 1) input = { ...input, weapon_switch: -1, weapon_scroll: 0 }
    }
    return batch
}

export function playbackTime(target: number, previous: number, elapsed: number) {
    if (elapsed > 250 || Math.abs(target - previous) > 500) return target
    const dt = Math.max(0, elapsed)
    return Math.max(previous + dt * 0.9, Math.min(target, previous + dt * 1.1))
}
