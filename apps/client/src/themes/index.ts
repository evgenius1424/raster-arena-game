import { foundry } from './foundry'
import type { ThemePack } from './types'

export type {
    CharacterArt,
    CharacterSizes,
    MapGrid,
    PartArt,
    Point,
    ThemePack,
    TileTeam,
    WeaponArt,
} from './types'

export const DEFAULT_THEME = 'foundry'

const THEMES: Record<string, ThemePack> = { foundry }

export function getTheme(id: string | null | undefined): ThemePack {
    return THEMES[id ?? DEFAULT_THEME] ?? (THEMES[DEFAULT_THEME] as ThemePack)
}

export function listThemes(): ThemePack[] {
    return Object.values(THEMES)
}
