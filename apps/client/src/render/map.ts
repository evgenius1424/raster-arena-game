import { prepareInventory } from './hud'
import { setEffectGrid, contactDust, prepareEffects } from './effects'
import * as PIXI from 'pixi.js'
import { hashString } from '../core/random'
import { Map, type Item } from '../game/map'
import { backdrop, items, renderer, theme, tiles } from './app'
import { WEAPON_ITEM_MAP } from './constants'
import type { ItemId, Point, MapGrid } from '../themes/types'
import { getView, isLargeMap, mapDensity, onDensityChange, recalcCamera } from './camera'
import { PhysicsConstants } from '../game/physics'
import { now as clockNow } from './clock'
import { artSprite, canvasTexture } from './textures'
import { bakeMapArt, createGrid, type MapArt } from '../themes/bake'
import { bakeAhead, isBaking, keepBakes, releaseArt, takeBake } from './bakeAhead'
import { mountProps, drawProps } from './props'
import { mountGarland, drawGarland } from './garland'
import { mountFlyover, drawFlyover } from './flyover'
import { FX, emit } from './fx'
import { setWeatherGrid } from './weather'
import { addToScenery, mountScenery, type PlaceInScene } from './scenery'
import { drawScoreboard, mountScoreboard } from './scoreboard'
import { drawStands, mountStands } from './stands'
import { drawTerrain, mountTerrain } from './terrain'
import { prepareLight, setLightGrid } from './lights'
import { setShadowGrid } from './shadows'
import { onRigContact, prepareWeapons, setRigGrid, weaponSprite } from './rig'

const ITEM_BOB = 1.5
const ITEM_GLOW = 43

export interface Scene {
    themeId?: string
    text?: string
}

interface ItemSprite extends Point {
    item: Item
    sprite: PIXI.Sprite
    glow: PIXI.Sprite
    color: number
    phase: number
    active: boolean
}

const itemSprites: ItemSprite[] = []
let rendering = false
let mounted: MapArt | null = null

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
    const seed = mapSeed(grid)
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
    const ahead = takeBake(bakeJob({ themeId: theme.id }))
    const art = ahead ?? bakeMapArt(theme, grid, seed, density, isLargeMap())
    const { canvas, live } = art
    mountProps(tiles, grid, live)
    mountGarland(live.bulbs)
    const sprite = new PIXI.Sprite(canvasTexture(canvas))
    sprite.scale.set(1 / density)
    tiles.addChildAt(sprite, 0)
    mountScenery(live.scenery ?? [], grid.cols * grid.tileW, grid.rows * grid.tileH)
    const place: PlaceInScene = live.scenery
        ? addToScenery
        : (node) => tiles.addChildAt(node, tiles.getChildIndex(sprite) + 1)
    mountStands(live.stands ?? [], grid, place)
    mountScoreboard(live.scoreboard, live.scenery ? null : grid, density, place)
    mountTerrain(grid, density)
    mountFlyover(tiles, grid, live.flyover, sprite.texture)
    releaseArt(mounted)
    mounted = art
    console.info(
        `[map] ${ahead ? 'mounted' : 'baked'} ${canvas.width}x${canvas.height} (x${density}) in ${Math.round(performance.now() - started)} ms`,
    )

    for (const item of Map.getItems()) {
        const weaponId = WEAPON_ITEM_MAP[item.type]
        const isWeapon = weaponId !== undefined
        const sprite = isWeapon
            ? weaponSprite(weaponId)
            : artSprite(theme.item(item.type as ItemId, density))
        const color = isWeapon
            ? (theme.fx.muzzle[weaponId]?.color ?? 0xffffff)
            : (theme.fx.item[item.type as ItemId] ?? 0xffffff)
        const glow = new PIXI.Sprite(FX.glow)
        glow.anchor.set(0.5)
        glow.blendMode = 'add'
        glow.tint = color
        const x = item.col * PhysicsConstants.TILE_W + PhysicsConstants.TILE_W / 2
        const y = item.row * PhysicsConstants.TILE_H + PhysicsConstants.TILE_H / 2
        glow.position.set(x, y)
        sprite.position.set(x, y)
        const entry: ItemSprite = {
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
    return createGrid(Map.getText(), PhysicsConstants.TILE_W, PhysicsConstants.TILE_H)
}

export function prepareScene(scene: Scene) {
    return bakeAhead(bakeJob(scene))
}

export function warmScene(scene: Scene) {
    return isBaking() ? Promise.resolve() : prepareScene(scene)
}

export function keepScenes(scenes: Scene[]) {
    keepBakes(scenes.map(bakeJob))
}

function bakeJob({ themeId = theme.id, text = Map.getText() }) {
    const grid = createGrid(text, PhysicsConstants.TILE_W, PhysicsConstants.TILE_H)
    return {
        themeId,
        text,
        tileW: PhysicsConstants.TILE_W,
        tileH: PhysicsConstants.TILE_H,
        seed: mapSeed(grid),
        density: mapDensity(grid),
        layered: isLargeMap(grid),
    }
}

function showItem(entry: ItemSprite) {
    entry.sprite.visible = entry.item.active
    entry.glow.visible = entry.item.active
}

function respawnFlash(entry: ItemSprite) {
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

function mapSeed({ cols, rows, tile }: Required<MapGrid>) {
    const param = new URLSearchParams(location.search).get('seed')
    const tiles = Array.from({ length: cols * rows }, (_, i) =>
        tile(i % cols, Math.floor(i / cols)),
    )
    const source = param ?? `${cols}x${rows}:${tiles.join('')}`
    return hashString(source)
}
