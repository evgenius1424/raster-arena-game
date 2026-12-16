import * as PIXI from 'pixi.js'
import { hashString } from '@game/sprites'
import { Map } from '../game/map'
import { getItemIcon } from './assets'
import { items, theme, tiles } from './app'
import { WEAPON_ITEM_MAP } from './constants'
import { getView, onDensityChange, recalcCamera } from './camera'
import { PhysicsConstants } from '../game/physics'
import { canvasTexture } from './textures'
import { weaponSprite } from './rig'

const TEAM_BY_COLOR = { 0xff4444: 'red', 0x4444ff: 'blue' }

const itemSprites = []
let bakedTexture = null
let rendering = false

onDensityChange(() => {
    if (!rendering && Map.getCols()) renderMap()
})

export function renderMap() {
    rendering = true
    recalcCamera()
    rendering = false
    tiles.removeChildren()
    items.removeChildren()
    itemSprites.length = 0

    const density = getView().density
    bakedTexture?.destroy(true)
    const started = performance.now()
    const canvas = theme.bakeMap(createMapGrid(), mapSeed(), density)
    bakedTexture = canvasTexture(canvas)
    const sprite = new PIXI.Sprite(bakedTexture)
    sprite.scale.set(1 / density)
    tiles.addChild(sprite)
    console.info(
        `[map] baked ${canvas.width}x${canvas.height} (x${density}) in ${Math.round(performance.now() - started)} ms`,
    )

    for (const item of Map.getItems()) {
        const isWeapon = item.type.startsWith('weapon_')
        let sprite
        if (isWeapon) {
            sprite = weaponSprite(WEAPON_ITEM_MAP[item.type])
        } else {
            const tex = getItemIcon(item.type)
            if (!tex) continue
            sprite = new PIXI.Sprite(tex)
            sprite.anchor.set(0.5)
            sprite.scale.set((PhysicsConstants.TILE_H * 1.2) / Math.max(tex.width, tex.height))
        }
        sprite.x = item.col * PhysicsConstants.TILE_W + PhysicsConstants.TILE_W / 2
        sprite.y = item.row * PhysicsConstants.TILE_H + PhysicsConstants.TILE_H / 2
        sprite.visible = item.active
        itemSprites.push({ item, sprite })
        items.addChild(sprite)
    }
}

export function updateItemSprites() {
    for (const { item, sprite } of itemSprites) {
        sprite.visible = item.active
    }
}

function createMapGrid() {
    return {
        cols: Map.getCols(),
        rows: Map.getRows(),
        tileW: PhysicsConstants.TILE_W,
        tileH: PhysicsConstants.TILE_H,
        solid: (col, row) => Map.isBrick(col, row),
        team: (col, row) => {
            if (!Map.isBrick(col, row)) return null
            return TEAM_BY_COLOR[Map.getTileColor(col, row)] ?? 'neutral'
        },
    }
}

function mapSeed() {
    const param = new URLSearchParams(location.search).get('seed')
    const source = param ?? `${Map.getCols()}x${Map.getRows()}:${Map.getBricksFlat().join('')}`
    return hashString(source)
}
