import { createRandom } from '../core/random'
import type { RoomStyle } from '../themes/types'

const EARLY_TAPS = 9
const EARLY_SPAN = 0.06

export function impulseResponse(room: RoomStyle, rate: number, seed = 7): Float32Array[] {
    const length = Math.round(room.seconds * rate)
    const channels = [0, 1].map((ch) => {
        const rng = createRandom(seed + ch * 7717)
        const out = new Float32Array(length)
        let lp = 0
        for (let i = 0; i < length; i++) {
            const t = i / length
            const decay = Math.pow(1 - t, 3.2) * Math.exp(-t * 2.5)
            const tone = room.tone * (1 - t * 0.85)
            lp += tone * (rng() * 2 - 1 - lp)
            out[i] = lp * decay
        }
        for (let k = 0; k < EARLY_TAPS; k++) {
            const at = Math.round((0.004 + rng() * EARLY_SPAN) * rate)
            if (at < length) out[at]! += (rng() < 0.5 ? -1 : 1) * room.early * (1 - k / EARLY_TAPS)
        }
        const ramp = Math.round(0.002 * rate)
        for (let i = 0; i < ramp && i < length; i++) out[i]! *= i / ramp
        return out
    })
    normalise(channels)
    return channels
}

function normalise(channels: Float32Array[]) {
    let energy = 0
    for (const ch of channels) for (let i = 0; i < ch.length; i++) energy += ch[i]! * ch[i]!
    const scale = energy > 0 ? 1 / Math.sqrt(energy / channels.length) : 1
    for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i]! *= scale * 0.5
}
