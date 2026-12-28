import { getWasmModuleSync, initWasm, wasmMemory } from '../wasm/client'
import type { SimRows } from './simRows'
import type { ItemId } from '../themes/types'

export type ItemType = ItemId | `weapon_${string}`

export type ItemDef =
    | { kind: 'health' | 'armor'; amount: number; max: number }
    | { kind: 'boost' }
    | { kind: 'weapon'; weaponId: number }

export interface Item {
    type: ItemType
    effect: ItemDef
    row: number
    col: number
    active: boolean
    respawnTimer: number
}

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

const texts = new globalThis.Map<string, string>()
const state = {
    text: '',
    rows: 0,
    cols: 0,
    tiles: [] as number[],
    items: [] as Item[],
}

interface RustMapView {
    rows: number
    cols: number
    tiles: number[]
    items: {
        kind: string
        row: number
        col: number
        active: boolean
        respawn_timer: number
        effect: ItemDef
    }[]
}

export function readMapView(text: string): RustMapView {
    return JSON.parse(getWasmModuleSync().map_view(text))
}

export const Map = {
    async loadFromQuery() {
        const params = new URLSearchParams(location.search)
        const mapText = params.has('maptext')
            ? params.get('maptext')
            : await loadMapText(params.get('mapfile') ?? 'crucible')

        await initWasm()
        if (mapText) {
            parseMapText(mapText)
        }
    },
    async loadFromName(mapName: string) {
        const mapText = await loadMapText(mapName)
        await initWasm()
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

    getRows: () => state.rows,
    getCols: () => state.cols,
    getTiles: () => state.tiles,
    getItems: () => state.items,
    getText: () => state.text,

    syncItems(rows: SimRows, onChange?: (item: Item) => void) {
        const count = rows.write_items()
        const row = wasmMemory().f64
        const base = rows.items_ptr() >> 3
        for (let i = 0; i < count; i++) {
            const item = state.items[i]
            const active = row[base + i] === 0
            const changed = item.active !== active
            item.active = active
            item.respawnTimer = row[base + i] | 0
            if (changed) onChange?.(item)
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
    const map = readMapView(mapText)
    state.text = mapText
    state.rows = map.rows
    state.cols = map.cols
    state.tiles = map.tiles
    state.items = map.items.map(({ kind, row, col, active, respawn_timer, effect }) => ({
        type: kind.replace(/^Weapon/, 'weapon_').toLowerCase() as ItemType,
        effect,
        row,
        col,
        active,
        respawnTimer: respawn_timer,
    }))
}
