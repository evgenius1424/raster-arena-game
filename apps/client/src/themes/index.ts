import { foundry } from './foundry'
import { wizard } from './wizard'
import { noir } from './noir'
import type { ThemePack } from './types'

export type {
    Art,
    CharacterArt,
    CharacterSizes,
    ExplosionFx,
    FxStyle,
    ItemId,
    MapGrid,
    Point,
    ProjectileFx,
    ProjectileKind,
    SoundId,
    SoundPreset,
    ThemePack,
    TileTeam,
    UiTokens,
    Voice,
    WeaponArt,
} from './types'

export { SOUND_IDS } from './types'

export const DEFAULT_THEME = 'foundry'

const THEMES: Record<string, ThemePack> = { foundry, wizard, noir }

export function getTheme(id: string | null | undefined): ThemePack {
    return THEMES[id ?? DEFAULT_THEME] ?? (THEMES[DEFAULT_THEME] as ThemePack)
}

export function listThemes(): ThemePack[] {
    return Object.values(THEMES)
}
