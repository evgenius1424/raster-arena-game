import * as PIXI from 'pixi.js'
import { Color } from 'pixi.js'
import {
    findTerrain,
    type Pad,
    type Pool,
    type Portal,
    type TerrainCue,
    type TerrainGrid,
} from '../game/terrain'
import {
    LAVA_DIP,
    PORTAL,
    blotchArt,
    chevronArt,
    frameArt,
    lavaArt,
    lavaDepth,
    padArt,
    swirlArt,
} from '../themes/terrain'
import { liquid, terrain, theme } from './app'
import { now } from './clock'
import { FRAMES, FX, burst, emit, rand } from './fx'
import { Quads, corners, pen } from './quads'
import { visualRandom } from './random'
import { artSprite, canvasTexture } from './textures'
import type { Point } from '../themes/types'

const LIQUID_ALPHA = 0.88
const WAVE_STEP = 8
const CREST = 0.9
const EMBER_MS = 220
const CHEVRONS = 3
const CHEVRON_RISE = 26
const CHEVRON_MS = 1100
const KICK_MS = 260
const SPIN = { entrance: 0.0032, exit: -0.0012 }

type LivePool = ReturnType<typeof mountPool>
type LivePad = ReturnType<typeof mountPad>
type LivePortal = ReturnType<typeof mountPortal>

let pools: LivePool[] = []
let pads: LivePad[] = []
let portals: LivePortal[] = []

export function mountTerrain(grid: TerrainGrid, density: number) {
    for (const layer of [terrain, liquid])
        for (const child of layer.removeChildren())
            child.destroy({ children: true, texture: true, textureSource: true })
    const found = findTerrain(grid)
    pools = found.pools.map((pool) => mountPool(pool, density))
    pads = found.pads.map((pad) => mountPad(pad, density))
    portals = [
        ...found.entrances.map((portal) => mountPortal(portal, true, density)),
        ...found.exits.map((portal) => mountPortal(portal, false, density)),
    ]
}

export function drawTerrain() {
    const time = now()
    for (const pool of pools) drawPool(pool, time)
    for (const pad of pads) drawPad(pad, time)
    for (const { swirl, spin } of portals) swirl.rotation = time * spin
}

export function playTerrainCue(cue: TerrainCue) {
    if (cue.type === 'burn') splash(cue)
    else if (cue.type === 'launch') launch(cue.pad)
    else {
        const color = colorOf(theme.terrain.portals[cue.from.pair])
        flare(cue.from, color)
        flare(cue.to, color)
    }
}

function mountPool(pool: Pool, density: number) {
    const body = new PIXI.Sprite(canvasTexture(lavaArt(theme.terrain, pool, density)))
    body.scale.set(1 / density)
    body.position.set(pool.x, pool.y + LAVA_DIP)
    const flows = [1, -1].map((dir) => {
        const texture = canvasTexture(blotchArt(theme.terrain, density))
        texture.source.addressMode = 'repeat'
        const flow = new PIXI.TilingSprite({
            texture,
            width: pool.width,
            height: lavaDepth(pool) - 3,
            tileScale: { x: dir / density, y: 1 / density },
        })
        flow.position.set(pool.x, pool.y + LAVA_DIP + 3)
        flow.alpha = dir > 0 ? 0.9 : 0.55
        return flow
    })
    const crest = new Quads((Math.ceil(pool.width / WAVE_STEP) + 1) * 2)
    crest.setSource(FX.white.source)
    crest.position.set(pool.x, pool.y + LAVA_DIP)
    const group = new PIXI.Container()
    group.alpha = LIQUID_ALPHA
    group.addChild(body, ...flows, crest)
    liquid.addChild(group)
    const { top, crest: crestColor } = theme.terrain.lava
    return {
        ...pool,
        flows,
        crest,
        top: Color.shared.setValue(top).toNumber(),
        crestColor: Color.shared.setValue(crestColor).toNumber(),
        nextEmber: 0,
    }
}

function mountPad({ x, y }: Pad, density: number) {
    const plate = artSprite(padArt(theme.terrain, density))
    plate.position.set(x, y)
    const texture = canvasTexture(chevronArt(theme.terrain, density).canvas)
    const chevrons = Array.from({ length: CHEVRONS }, () => {
        const sprite = artSprite(chevronArt(theme.terrain, density), texture)
        sprite.x = x
        return sprite
    })
    terrain.addChild(...chevrons, plate)
    return { x, y, plate, chevrons, kickedAt: -Infinity }
}

function mountPortal({ x, y, pair }: Portal, entrance: boolean, density: number) {
    const group = new PIXI.Container()
    const swirl = artSprite(swirlArt(theme.terrain, pair, density))
    const squashed = new PIXI.Container()
    squashed.scale.x = PORTAL.squash
    squashed.addChild(swirl)
    squashed.alpha = entrance ? 1 : 0.35
    group.addChild(artSprite(frameArt(theme.terrain, pair, density)), squashed)
    group.position.set(x, y - PORTAL.height / 2)
    terrain.addChild(group)
    return { swirl, spin: entrance ? SPIN.entrance : SPIN.exit }
}

function drawPool(pool: LivePool, time: number) {
    const { crest, flows, width } = pool
    flows[0].tilePosition.x = time * 0.007
    flows[1].tilePosition.x = -time * 0.004
    crest.clear()
    pen.alpha = LIQUID_ALPHA
    for (let x = 0; x < width; x += WAVE_STEP) {
        const next = Math.min(width, x + WAVE_STEP)
        const from = wave(x, time) - 1
        const to = wave(next, time) - 1
        strip(crest, x, next, from, to, 5, 5, pool.top)
        strip(crest, x, next, from - CREST, to - CREST, from + CREST, to + CREST, pool.crestColor)
    }
    crest.upload()
    if (time < pool.nextEmber) return
    pool.nextEmber = time + EMBER_MS * (0.5 + visualRandom())
    emit({
        x: pool.x + visualRandom() * width,
        y: pool.y + LAVA_DIP,
        vx: rand(-0.12, 0.12),
        vy: rand(-0.7, -0.25),
        gravity: 0.004,
        size0: rand(3, 7),
        size1: 1,
        life: rand(40, 90),
        color: theme.terrain.lava.ember,
        alpha: 0.8,
        low: true,
    })
}

function wave(x: number, time: number) {
    return Math.sin(x * 0.045 + time * 0.0017) * 1.3 + Math.sin(x * 0.11 - time * 0.0023) * 0.7
}

function strip(
    layer: Quads,
    left: number,
    right: number,
    topLeft: number,
    topRight: number,
    bottomLeft: number,
    bottomRight: number,
    color: number,
) {
    corners[0] = corners[6] = left
    corners[2] = corners[4] = right
    corners[1] = topLeft
    corners[3] = topRight
    corners[5] = bottomRight
    corners[7] = bottomLeft
    layer.shape(FRAMES.white, color, false)
}

function drawPad(pad: LivePad, time: number) {
    const { y, plate, chevrons, kickedAt } = pad
    const kick = Math.max(0, 1 - (time - kickedAt) / KICK_MS)
    plate.y = y - 5 * kick * kick
    for (let i = 0; i < chevrons.length; i++) {
        const t = (time / CHEVRON_MS + i / CHEVRONS) % 1
        chevrons[i].y = y - 10 - t * CHEVRON_RISE
        chevrons[i].alpha = Math.sin(t * Math.PI) * (0.65 + 0.35 * kick)
    }
}

function launch({ x, y }: Point) {
    const pad = pads.find((p) => p.x === x && p.y === y)
    if (pad) pad.kickedAt = now()
    const color = colorOf(theme.terrain.pad)
    emit({ x, y: y - 6, tex: 'ring', size0: 8, size1: 46, color, alpha: 0.8, life: 16 })
    burst(7, () => ({
        x: x + rand(-10, 10),
        y: y - 6,
        vx: rand(-0.6, 0.6),
        vy: rand(-3.4, -1.4),
        drag: 0.95,
        size0: 5,
        size1: 1,
        life: rand(14, 26),
        color,
    }))
}

function flare({ x, y }: Point, color: number) {
    const middle = y - PORTAL.height / 2
    emit({ x, y: middle, tex: 'ring', size0: 14, size1: 64, color, alpha: 0.9, life: 18 })
    burst(12, () => {
        const angle = visualRandom() * Math.PI * 2
        const speed = rand(0.8, 2.6)
        return {
            x,
            y: middle,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            drag: 0.93,
            size0: 6,
            size1: 1,
            life: rand(16, 30),
            color,
        }
    })
}

function splash({ x, y }: Point) {
    burst(8, () => ({
        x: x + rand(-8, 8),
        y: y - 14,
        vx: rand(-1.1, 1.1),
        vy: rand(-2.8, -1),
        gravity: 0.12,
        size0: rand(4, 7),
        size1: 2,
        life: rand(18, 32),
        color: theme.terrain.lava.ember,
    }))
}

function colorOf(css: string) {
    return Number.parseInt(css.slice(1), 16)
}
