import { blastbeat, breakdown } from './blastbeat'
import { buzzer } from './buzzer'
import { christmas } from './christmas'
import { coral } from './coral'
import { foundry } from './foundry'
import { noir } from './noir'
import { folklore } from './folklore'
import { fortissimo } from './fortissimo'
import { wedding } from './wedding'
import { sakura } from './sakura'
import { wizard } from './wizard'
import type { ThemePack } from './types'

export type { ItemId, MapGrid, ProjectileKind, SoundId, ThemePack, TileTeam } from './types'

export { SOUND_IDS } from './types'

const DEFAULT_THEME = 'foundry'

const THEMES: Record<string, ThemePack> = {
    foundry,
    wizard,
    noir,
    christmas,
    sakura,
    folklore,
    fortissimo,
    wedding,
    buzzer,
    coral,
    blastbeat,
    breakdown,
}

export function getTheme(id: string | null | undefined): ThemePack {
    return THEMES[id ?? DEFAULT_THEME] ?? (THEMES[DEFAULT_THEME] as ThemePack)
}

export function themeAfter(id: string, direction = 1): string {
    const ids = Object.keys(THEMES)
    return ids[(ids.indexOf(id) + direction + ids.length) % ids.length]!
}

export function listThemes(): ThemePack[] {
    return Object.values(THEMES)
}
