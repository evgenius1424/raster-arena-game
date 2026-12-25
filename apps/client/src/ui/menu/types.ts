import type { ReactNode } from 'react'
import type { Outfit } from '../../core/playerOutfit'

export type Page =
    'root' | 'look' | 'theme' | 'map' | 'mode' | 'level' | 'settings' | 'controls' | 'name'

export type RoomInfo = {
    role: 'host' | 'guest' | 'member'
    via: 'server' | 'p2p'
    notice?: string | null
    code: string
    link: string
    created?: boolean
    status: 'connecting' | 'hosting' | 'joined' | 'failed' | 'closed'
    error?: string
    players: number | null
    online: boolean
    route?: 'direct' | 'relayed' | 'server' | null
    pingMs: number | null
}

export type Arena = { theme?: string; map?: string }

export type MenuActions = {
    setBots(count: number): void
    botCount(): number
    botLevel(): string
    setBotLevel(level: string): void
    setMode(mode: string): void
    wantedMode(): string
    loadMap(name: string, theme?: string): Promise<boolean>
    expect(arenas: Arena[]): void
    restartMatch(): void
    setTheme(id: string): void
    saveTheme(): void
    wantedTheme(): string
    isDemo(): boolean
    play(): void
    isOnline(): boolean
    room(): RoomInfo | null
    hostGame(match: { mode: string; map: string }): Promise<void>
    leaveGame(): void
    botFill(): number
    setBotFill(target: number): void
    playerName(): string
    renamePlayer(name: string): void
    playerOutfit(): Outfit
    changeOutfit(changes: Partial<Outfit>): void
    currentMap(): string
    wantedMap(): string
}

export type Row = {
    id: string
    label: string
    hint?: string
    value?: string
    meter?: number
    icon?: ReactNode
    thumb?: string
    keywords?: string[]
    current?: boolean
    opens?: boolean
    action?: string
    leadsTo?: Arena[]
    step?(direction: number): void
    run(): void
}

export type Section = { id: string; heading?: string; rows: Row[] }
