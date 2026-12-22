import { setEffectGrid, contactDust } from './effects'
import * as PIXI from 'pixi.js'
import { hashString } from '../core/random'
import { Map } from '../game/map'
import { items, theme, tiles } from './app'
import { WEAPON_ITEM_MAP } from './constants'
import { getView, onDensityChange, recalcCamera } from './camera'
import { PhysicsConstants } from '../game/physics'
import { now as clockNow } from './clock'
import { artSprite, canvasTexture } from './textures'
import { quality } from './quality'
import { visualRandom } from './random'
import { FX, emit } from './fx'
import { setWeatherGrid } from './weather'
import { setLightGrid } from './lights'
import { setShadowGrid } from './shadows'
import { onRigContact, setRigGrid, weaponSprite } from './rig'

const TEAM_BY_COLOR = { 0xff4444: 'red', 0x4444ff: 'blue' }

const ITEM_BOB = 1.5
const ITEM_GLOW = 43

const itemSprites = []
const flickers = []
let torchCount = 0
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
    const grid = createMapGrid()
    const seed = mapSeed()
    setWeatherGrid(grid, seed)
    setLightGrid(grid)
    setEffectGrid(grid)
    setShadowGrid(grid)
    setRigGrid(grid)
    onRigContact(contactDust)
    torchCount = 0
    const canvas = theme.bakeMap(grid, seed, density, registerTorch)
    bakedTexture = canvasTexture(canvas)
    const sprite = new PIXI.Sprite(bakedTexture)
    sprite.scale.set(1 / density)
    tiles.addChild(sprite)
    for (let i = 0; i < torchCount; i++) tiles.addChild(flickers[i].sprite)
    console.info(
        `[map] baked ${canvas.width}x${canvas.height} (x${density}) in ${Math.round(performance.now() - started)} ms`,
    )

    for (const item of Map.getItems()) {
        const isWeapon = item.type.startsWith('weapon_')
        const sprite = isWeapon
            ? weaponSprite(WEAPON_ITEM_MAP[item.type])
            : artSprite(theme.item(item.type, density))
        const color = isWeapon
            ? (theme.fx.muzzle[WEAPON_ITEM_MAP[item.type]]?.color ?? 0xffffff)
            : (theme.fx.item[item.type] ?? 0xffffff)
        const glow = new PIXI.Sprite(FX.glow)
        glow.anchor.set(0.5)
        glow.blendMode = 'add'
        glow.tint = color
        const x = item.col * PhysicsConstants.TILE_W + PhysicsConstants.TILE_W / 2
        const y = item.row * PhysicsConstants.TILE_H + PhysicsConstants.TILE_H / 2
        glow.position.set(x, y)
        sprite.position.set(x, y)
        const entry = {
            item,
            sprite,
            glow,
            x,
            y,
            color,
            phase: (item.col * 7 + item.row * 13) % 10,
            active: item.active,
        }
        itemSprites.push(entry)
        items.addChild(glow, sprite)
        showItem(entry)
    }
}

export function updateItemSprites() {
    const t = clockNow() / 1000
    for (let i = 0; i < torchCount; i++) {
        const { sprite, phase } = flickers[i]
        sprite.visible = quality.fx.lights
        sprite.alpha =
            0.065 + 0.035 * Math.sin(t * 7 + phase) + 0.025 * Math.sin(t * 13 + 2 * phase)
    }
    for (const entry of itemSprites) {
        if (entry.item.active !== entry.active) {
            entry.active = entry.item.active
            if (entry.active) respawnFlash(entry)
        }
        showItem(entry)
        if (!entry.active) continue
        const wave = Math.sin(t * 2.2 + entry.phase)
        entry.sprite.y = entry.y + wave * ITEM_BOB
        entry.glow.alpha = 0.72 + wave * 0.09
        entry.glow.scale.set((ITEM_GLOW + wave * 2) / 128)
        if (entry.item.type === 'boost' || entry.item.type === 'health100')
            entry.sprite.rotation = Math.sin(t * 1.3) * 0.15
    }
}

export function createMapGrid() {
    return {
        cols: Map.getCols(),
        rows: Map.getRows(),
        tileW: PhysicsConstants.TILE_W,
        tileH: PhysicsConstants.TILE_H,
        solid: (col, row) => Map.isSolid(col, row),
        team: (col, row) => {
            if (!Map.isSolid(col, row)) return null
            return TEAM_BY_COLOR[Map.getTileColor(col, row)] ?? 'neutral'
        },
    }
}

function registerTorch(x, y) {
    if (torchCount >= 3) return
    if (torchCount === flickers.length) {
        const sprite = new PIXI.Sprite(FX.glow)
        sprite.anchor.set(0.5)
        sprite.blendMode = 'add'
        sprite.tint = 0xff9438
        sprite.scale.set(18 / 128)
        flickers.push({ sprite, phase: 0 })
    }
    const f = flickers[torchCount++]
    f.phase = visualRandom() * Math.PI * 2
    f.sprite.position.set(x, y)
    f.sprite.alpha = 0
}

function showItem(entry) {
    entry.sprite.visible = entry.item.active
    entry.glow.visible = entry.item.active
}

function respawnFlash(entry) {
    emit({
        x: entry.x,
        y: entry.y,
        tex: 'ring',
        size0: 6,
        size1: 44,
        color: entry.color,
        alpha: 0.9,
        life: 18,
    })
    emit({ x: entry.x, y: entry.y, size0: 40, size1: 20, color: entry.color, alpha: 0.8, life: 16 })
}

function mapSeed() {
    const param = new URLSearchParams(location.search).get('seed')
    const source = param ?? `${Map.getCols()}x${Map.getRows()}:${Map.getSolidFlat().join('')}`
    return hashString(source)
}
