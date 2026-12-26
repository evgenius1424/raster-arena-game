import { SOUND_META } from './catalog'
import type { SoundId } from '../themes/types'

export function layer(id: SoundId, bank: string, sampleGain: number, dry?: number) {
    return {
        samples: Array.from({ length: SOUND_META[id].variants }, (_, i) => `${bank}-${i}.wav`),
        sampleGain,
        dry,
    }
}
