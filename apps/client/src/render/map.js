import * as PIXI from 'pixi.js'
import { hashString } from '@game/sprites'
import { Map } from '../game/map'
import { getItemIcon, getWeaponIcon } from './assets'
import { items, theme, tiles } from './app'
import { WEAPON_ITEM_MAP } from './constants'
import { recalcCamera } from './camera'
import { PhysicsConstants } from '../game/physics'
import { bufferToTexture } from './textures'

const TEAM_BY_COLOR = { 0xff4444: 'red', 0x4444ff: 'blue' }

const itemSprites = []
let bakedTexture = null

export function renderMap() {
    tiles.removeChildren()
    items.removeChildren()
    itemSprites.length = 0

    bakedTexture?.destroy(true)
    const started = performance.now()
    const buffer = theme.bakeMap(createMapGrid(), mapSeed())
    bakedTexture = bufferToTexture(buffer)
    tiles.addChild(new PIXI.Sprite(bakedTexture))
    console.info(
        `[map] baked ${buffer.width}x${buffer.height} in ${Math.round(performance.now() - started)} ms`,
    )

    for (const item of Map.getItems()) {
        const isWeapon = item.type.startsWith('weapon_')
        const tex = isWeapon ? getWeaponIcon(WEAPON_ITEM_MAP[item.type]) : getItemIcon(item.type)
        if (!tex) continue

        const sprite = new PIXI.Sprite(tex)
        const scale = isWeapon
            ? 1
            : (PhysicsConstants.TILE_H * 1.2) / Math.max(tex.width, tex.height)
        sprite.anchor.set(0.5)
        sprite.scale.set(scale)
        sprite.x = item.col * PhysicsConstants.TILE_W + PhysicsConstants.TILE_W / 2
        sprite.y = item.row * PhysicsConstants.TILE_H + PhysicsConstants.TILE_H / 2
        sprite.visible = item.active
        itemSprites.push({ item, sprite })
        items.addChild(sprite)
    }

    recalcCamera()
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
