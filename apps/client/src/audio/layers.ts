import { SOUND_META } from './catalog'
import type { SoundId } from '../themes/types'

// Keep the procedural voice playable on its own during loading and offline.
export function layer(id: SoundId, bank: string, sampleGain: number) {
    return {
        samples: Array.from({ length: SOUND_META[id].variants }, (_, i) => `${bank}-${i}.wav`),
        sampleGain,
    }
}
