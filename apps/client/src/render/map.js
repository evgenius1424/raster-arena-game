import { prepareInventory } from './hud'
import { setEffectGrid, contactDust, prepareEffects } from './effects'
import * as PIXI from 'pixi.js'
import { hashString } from '../core/random'
import { Map } from '../game/map'
import { backdrop, items, renderer, theme, tiles } from './app'
import { WEAPON_ITEM_MAP } from './constants'
import { getView, isLargeMap, onDensityChange, recalcCamera } from './camera'
import { PhysicsConstants } from '../game/physics'
import { now as clockNow } from './clock'
import { artSprite, canvasTexture } from './textures'
import { mountProps, drawProps } from './props'
import { mountGarland, drawGarland } from './garland'
import { mountFlyover, drawFlyover } from './flyover'
import { FX, emit } from './fx'
import { setWeatherGrid } from './weather'
import { addToScenery, mountScenery } from './scenery'
import { drawScoreboard, mountScoreboard } from './scoreboard'
import { drawStands, mountStands } from './stands'
import { drawTerrain, mountTerrain } from './terrain'
import { prepareLight, setLightGrid } from './lights'
import { setShadowGrid } from './shadows'
import { onRigContact, prepareWeapons, setRigGrid, weaponSprite } from './rig'

const TEAM_BY_COLOR = { 0xff4444: 'red', 0x4444ff: 'blue' }

const ITEM_BOB = 1.5
const ITEM_GLOW = 43

const itemSprites = []
let rendering = false

onDensityChange(() => {
    if (!rendering && Map.getCols()) renderMap()
})

export function renderMap() {
    rendering = true
    recalcCamera()
    rendering = false
    for (const child of tiles.removeChildren())
        child.destroy({ texture: true, textureSource: true })
    for (const child of items.removeChildren()) child.destroy()
    itemSprites.length = 0

    const density = getView().density
    const started = performance.now()
    const grid = createMapGrid()
    const seed = mapSeed()
    setWeatherGrid(grid, seed)
    setLightGrid(grid)
    setEffectGrid(grid)
    setShadowGrid(grid)
    setRigGrid(grid)
    backdrop.visible = !theme.solidBackdrop
    if (theme.bakeCombatArt) {
        prepareLight(renderer)
        prepareInventory()
        prepareEffects()
        prepareWeapons(renderer, density)
    }
    onRigContact(contactDust)
    const live = { props: [], lamps: [], bulbs: [] }
    if (isLargeMap()) live.scenery = []
    const canvas = theme.bakeMap(grid, seed, density, live)
    mountProps(tiles, grid, live, canvas)
    mountGarland(live.bulbs)
    const sprite = new PIXI.Sprite(canvasTexture(canvas))
    sprite.scale.set(1 / density)
    tiles.addChildAt(sprite, 0)
    mountScenery(live.scenery ?? [], grid.cols * grid.tileW, grid.rows * grid.tileH)
    const place = live.scenery
        ? addToScenery
        : (node) => tiles.addChildAt(node, tiles.getChildIndex(sprite) + 1)
    mountStands(live.stands ?? [], grid, place)
    mountScoreboard(live.scoreboard, live.scenery ? null : grid, density, place)
    mountTerrain(grid, density)
    mountFlyover(tiles, grid, live.flyover, sprite.texture)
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
    drawProps()
    drawGarland()
    drawFlyover()
    drawStands()
    drawScoreboard()
    drawTerrain()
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
    const lines = Map.getText().replaceAll('\r', '').split('\n')
    return {
        reserved: (col, row) => !' 012'.includes(lines[row]?.[col] ?? ' '),
        cols: Map.getCols(),
        rows: Map.getRows(),
        tileW: PhysicsConstants.TILE_W,
        tileH: PhysicsConstants.TILE_H,
        solid: (col, row) => Map.isSolid(col, row),
        tile: (col, row) => Map.getTile(col, row),
        team: (col, row) => {
            if (!Map.isSolid(col, row)) return null
            return TEAM_BY_COLOR[Map.getTileColor(col, row)] ?? 'neutral'
        },
    }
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
    const source = param ?? `${Map.getCols()}x${Map.getRows()}:${Map.getTiles().join('')}`
    return hashString(source)
}
