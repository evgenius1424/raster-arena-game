import type { SoundId } from '../../themes/types'
import { LEGACY_FOUNDRY } from './foundry'
import { LEGACY_WIZARD } from './wizard'
import type { LegacyPreset, LegacySoundId } from './types'

export { renderLegacy } from './synth'

const TABLES: Record<string, Record<LegacySoundId, LegacyPreset>> = {
    foundry: LEGACY_FOUNDRY,
    wizard: LEGACY_WIZARD,
}

const ALIASES: Partial<Record<SoundId, LegacySoundId>> = {
    shaftStart: 'shaft',
    explodeBfg: 'explodePlasma',
    pain25: 'pain',
    pain50: 'pain',
    pain75: 'pain',
    pain100: 'pain',
    gib: 'death',
    pickupHealth5: 'pickupHealth',
    pickupHealth25: 'pickupHealth',
    pickupHealth50: 'pickupHealth',
    pickupArmorHeavy: 'pickupArmor',
    uiTick: 'pickupShard',
}

export function legacyPreset(themeId: string, id: SoundId): LegacyPreset | null {
    const table = TABLES[themeId] ?? LEGACY_FOUNDRY
    const key = (ALIASES[id] ?? id) as LegacySoundId
    return table[key] ?? null
}
