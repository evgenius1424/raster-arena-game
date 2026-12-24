import type { ItemId } from '../themes/types'
import type { ItemSnapshot } from '../net/protocol'

type TileColor = 'neutral' | 'red' | 'blue'

export type ItemType = ItemId | `weapon_${string}`

export interface Item {
    type: ItemType
    row: number
    col: number
    active: boolean
    respawnTimer: number
}

const TEAM_COLORS: Record<TileColor, number | null> = {
    neutral: null,
    red: 0xff4444,
    blue: 0x4444ff,
}

const TILE_CHARS: Record<string, TileColor> = { 0: 'neutral', 1: 'red', 2: 'blue' }

export const Tile = Object.freeze({
    OPEN: 0,
    SOLID: 1,
    JUMP_PAD: 2,
    LAVA: 3,
    ENTRANCE_A: 4,
    EXIT_A: 5,
    ENTRANCE_B: 6,
    EXIT_B: 7,
})

const TILE_TOKENS: Record<string, number> = {
    '^': Tile.JUMP_PAD,
    '~': Tile.LAVA,
    u: Tile.ENTRANCE_A,
    U: Tile.EXIT_A,
    v: Tile.ENTRANCE_B,
    V: Tile.EXIT_B,
}

const ITEM_TOKENS: Record<string, ItemType> = {
    H: 'health100',
    h: 'health25',
    5: 'health5',
    6: 'health50',
    A: 'armor100',
    a: 'armor50',
    Q: 'boost',
    M: 'weapon_machine',
    T: 'weapon_shotgun',
    3: 'weapon_grenade',
    4: 'weapon_rocket',
    L: 'weapon_rail',
    P: 'weapon_plasma',
    S: 'weapon_shaft',
    B: 'weapon_bfg',
}

const texts = new globalThis.Map<string, string>()
const state = {
    text: '',
    rows: 0,
    cols: 0,
    tiles: [] as number[],
    colors: [] as (number | null)[][],
    items: [] as Item[],
}

export function tileFromChar(char: string) {
    return TILE_CHARS[char] ? Tile.SOLID : (TILE_TOKENS[char] ?? Tile.OPEN)
}

export const Map = {
    async loadFromQuery() {
        const params = new URLSearchParams(location.search)
        const mapText = params.has('maptext')
            ? params.get('maptext')
            : await loadMapText(params.get('mapfile') ?? 'crucible')

        if (mapText) {
            parseMapText(mapText)
        }
    },
    async loadFromName(mapName: string) {
        const mapText = await loadMapText(mapName)
        if (mapText) {
            parseMapText(mapText)
            return true
        }
        return false
    },

    loadFromText(mapText: string) {
        parseMapText(mapText)
    },

    isSolid(col: number, row: number): boolean {
        return Map.getTile(col, row) === Tile.SOLID
    },

    getTile(col: number, row: number): number {
        const { rows, cols, tiles } = state
        if (row < 0 || col < 0 || row >= rows || col >= cols) return Tile.SOLID
        return tiles[row * cols + col]
    },

    getTileColor(col: number, row: number) {
        const { rows, cols, colors } = state
        if (row < 0 || col < 0 || row >= rows || col >= cols) return null
        return colors[row]?.[col] ?? null
    },

    getRows: () => state.rows,
    getCols: () => state.cols,
    getTiles: () => state.tiles,
    getItems: () => state.items,
    getText: () => state.text,

    setItemTimers(timers: ArrayLike<number>) {
        state.items.forEach((item, i) => {
            item.active = timers[i] === 0
            item.respawnTimer = timers[i]
        })
    },
    setItemStates(itemStates: ItemSnapshot[]) {
        if (!Array.isArray(itemStates) || itemStates.length !== state.items.length) return
        for (let i = 0; i < state.items.length; i++) {
            const src = itemStates[i]
            if (!src) continue
            state.items[i].active = !!src.active
            state.items[i].respawnTimer = src.respawn_timer ?? state.items[i].respawnTimer
        }
    },
}

export async function loadMapText(mapFile: string) {
    if (texts.has(mapFile)) return texts.get(mapFile)!
    const response = await fetch(`/maps/${mapFile}.txt`)

    if (!response.ok) {
        console.warn(`failed to load map: ${mapFile}`)
        return null
    }

    const text = await response.text()
    texts.set(mapFile, text)
    return text
}

function parseMapText(mapText: string) {
    state.text = mapText
    const lines = mapText.replaceAll('\r', '').replace(/\n+$/, '').split('\n')

    state.rows = lines.length
    state.cols = Math.max(...lines.map((l) => l.length))
    state.tiles = Array(state.rows * state.cols).fill(0)
    state.colors = []
    state.items = []

    for (let row = 0; row < state.rows; row++) {
        const line = lines[row] ?? ''
        state.colors[row] = []

        for (let col = 0; col < state.cols; col++) {
            const char = line[col] ?? ' '

            const team = TILE_CHARS[char]
            state.tiles[row * state.cols + col] = tileFromChar(char)
            state.colors[row][col] = team ? TEAM_COLORS[team] : null

            const itemType = ITEM_TOKENS[char]
            if (itemType) {
                state.items.push({ type: itemType, row, col, active: true, respawnTimer: 0 })
            }
        }
    }
}
