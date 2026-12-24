import { Tile } from './map'

const LAUNCH_SPEED = -4.5
const PAD_REACH = 48
const PORTAL_REACH = 48
const PORTAL_MIDDLE = 24
const SIZZLE_MS = 400

export function findTerrain({ cols, rows, tileW, tileH, tile }) {
    const pools = []
    const pads = []
    const entrances = []
    const exits = []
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

export function createTerrainWatch(terrain, feet) {
    const seen = new Map()
    return (players, now) => {
        const cues = []
        for (const player of players) {
            const { x, y, velocityY: vy, dead } = player
            const last = seen.get(player.id)
            const next = { x, y, vy, dead, sizzledAt: last?.sizzledAt ?? -Infinity }
            seen.set(player.id, next)
            if (!last || dead || last.dead) continue
            if (inPool(terrain.pools, x, y + feet) && now - next.sizzledAt > SIZZLE_MS) {
                next.sizzledAt = now
                cues.push({ type: 'burn', player, x, y: y + feet })
            }
            const pad = vy < LAUNCH_SPEED && last.vy >= LAUNCH_SPEED && padUnder(terrain, x, y)
            if (pad) cues.push({ type: 'launch', player, pad })
            const trip = findTrip(terrain, last, player)
            if (trip) cues.push({ type: 'teleport', player, ...trip })
        }
        return cues
    }
}

function findTrip({ entrances, exits }, last, { x, y }) {
    if (Math.hypot(x - last.x, y - last.y) < PORTAL_REACH) return null
    const from = closeTo(entrances, last.x, last.y)
    const to = closeTo(exits, x, y)
    return from && to && from.pair === to.pair ? { from, to } : null
}

function padUnder({ pads }, x, y) {
    return pads.find((pad) => Math.abs(pad.x - x) < PAD_REACH / 2 && pad.y - y < PAD_REACH * 2)
}

function closeTo(portals, x, y) {
    return portals.find(
        (p) => Math.abs(p.x - x) < PORTAL_REACH && Math.abs(p.y - PORTAL_MIDDLE - y) < PORTAL_REACH,
    )
}

function inPool(pools, x, y) {
    return pools.some((p) => x >= p.x && x < p.x + p.width && y >= p.y && y < p.y + p.height)
}

function measurePool(tile, col, row, tileW, tileH) {
    let width = 1
    let height = 1
    while (tile(col + width, row) === Tile.LAVA) width++
    while (tile(col, row + height) === Tile.LAVA) height++
    return { x: col * tileW, y: row * tileH, width: width * tileW, height: height * tileH }
}

function isEntrance(kind) {
    return kind === Tile.ENTRANCE_A || kind === Tile.ENTRANCE_B
}

function isExit(kind) {
    return kind === Tile.EXIT_A || kind === Tile.EXIT_B
}

function pairOf(kind) {
    return kind < Tile.ENTRANCE_B ? 0 : 1
}
