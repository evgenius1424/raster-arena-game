import { hypot } from '../core/math'
import { Tile } from './map'
import type { Point } from '../themes/types'
import type { Player } from './player'

export interface TerrainGrid {
    cols: number
    rows: number
    tileW: number
    tileH: number
    tile(col: number, row: number): number
}

export interface Pool extends Point {
    width: number
    height: number
}

export type Pad = Point

export interface Portal extends Point {
    pair: number
}

export type Terrain = ReturnType<typeof findTerrain>

export type TerrainWatch = ReturnType<typeof createTerrainWatch>

export type TerrainCue = { player: Player } & (
    | ({ type: 'burn' } & Point)
    | { type: 'launch'; pad: Pad }
    | { type: 'teleport'; from: Portal; to: Portal }
)

interface Sighting extends Point {
    vy: number
    dead: boolean
    sizzledAt: number
}

const LAUNCH_SPEED = -4.5
const PAD_REACH = 48
const PORTAL_REACH = 48
const PORTAL_MIDDLE = 24
const SIZZLE_MS = 400

export function findTerrain({ cols, rows, tileW, tileH, tile }: TerrainGrid) {
    const pools: Pool[] = []
    const pads: Pad[] = []
    const entrances: Portal[] = []
    const exits: Portal[] = []
    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            const kind = tile(col, row)
            const x = (col + 0.5) * tileW
            const floor = (row + 1) * tileH
            if (kind === Tile.JUMP_PAD) pads.push({ x, y: floor })
            else if (isEntrance(kind) && tile(col, row + 1) !== kind)
                entrances.push({ x, y: floor, pair: pairOf(kind) })
            else if (isExit(kind)) exits.push({ x, y: floor, pair: pairOf(kind) })
            else if (
                kind === Tile.LAVA &&
                tile(col - 1, row) !== kind &&
                tile(col, row - 1) !== kind
            )
                pools.push(measurePool(tile, col, row, tileW, tileH))
        }
    }
    return { pools, pads, entrances, exits }
}

export function createTerrainWatch(terrain: Terrain, feet: number) {
    const seen = new Map<number, Sighting>()
    const cues: TerrainCue[] = []
    // The result is one shared list, valid until the next call.
    return (players: Player[], now: number) => {
        if (cues.length) cues.length = 0
        for (let i = 0; i < players.length; i++) {
            const player = players[i]
            const last = seen.get(player.id)
            if (!last) {
                seen.set(player.id, sight(player))
                continue
            }
            if (!player.dead && !last.dead) look(player, last, now)
            last.x = player.x
            last.y = player.y
            last.vy = player.velocityY
            last.dead = player.dead
        }
        return cues
    }

    function look(player: Player, last: Sighting, now: number) {
        const { x, y } = player
        if (now - last.sizzledAt > SIZZLE_MS && inPool(terrain.pools, x, y + feet)) {
            last.sizzledAt = now
            cues.push({ type: 'burn', player, x, y: y + feet })
        }
        if (player.velocityY < LAUNCH_SPEED && last.vy >= LAUNCH_SPEED) {
            const pad = padUnder(terrain, x, y)
            if (pad) cues.push({ type: 'launch', player, pad })
        }
        if (hypot(x - last.x, y - last.y) < PORTAL_REACH) return
        const trip = findTrip(terrain, last, player)
        if (trip) cues.push({ type: 'teleport', player, ...trip })
    }
}

function sight({ x, y, velocityY: vy, dead }: Player): Sighting {
    return { x, y, vy, dead, sizzledAt: -1e9 }
}

function findTrip({ entrances, exits }: Terrain, last: Point, { x, y }: Point) {
    const from = closeTo(entrances, last.x, last.y)
    const to = closeTo(exits, x, y)
    return from && to && from.pair === to.pair ? { from, to } : null
}

function padUnder({ pads }: Terrain, x: number, y: number) {
    return pads.find((pad) => Math.abs(pad.x - x) < PAD_REACH / 2 && pad.y - y < PAD_REACH * 2)
}

function closeTo(portals: Portal[], x: number, y: number) {
    return portals.find(
        (p) => Math.abs(p.x - x) < PORTAL_REACH && Math.abs(p.y - PORTAL_MIDDLE - y) < PORTAL_REACH,
    )
}

function inPool(pools: Pool[], x: number, y: number) {
    for (const p of pools)
        if (x >= p.x && x < p.x + p.width && y >= p.y && y < p.y + p.height) return true
    return false
}

function measurePool(
    tile: TerrainGrid['tile'],
    col: number,
    row: number,
    tileW: number,
    tileH: number,
) {
    let width = 1
    let height = 1
    while (tile(col + width, row) === Tile.LAVA) width++
    while (tile(col, row + height) === Tile.LAVA) height++
    return { x: col * tileW, y: row * tileH, width: width * tileW, height: height * tileH }
}

function isEntrance(kind: number) {
    return kind === Tile.ENTRANCE_A || kind === Tile.ENTRANCE_B
}

function isExit(kind: number) {
    return kind === Tile.EXIT_A || kind === Tile.EXIT_B
}

function pairOf(kind: number) {
    return kind < Tile.ENTRANCE_B ? 0 : 1
}
