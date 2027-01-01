import { prepareInventory } from './hud'
import { setEffectGrid, contactDust, prepareEffects } from './effects'
import * as PIXI from 'pixi.js'
import { hashString } from '../core/random'
import { Map, type Item } from '../game/map'
import { backdrop, items, renderer, theme, tiles } from './app'
import type { ItemId, Point, MapGrid } from '../themes/types'
import { getView, isLargeMap, mapDensity, onDensityChange, recalcCamera } from './camera'
import { PhysicsConstants } from '../game/physics'
import { now as clockNow } from './clock'
import { canvasTexture } from './textures'
import { gearFor, type Gear } from './gear'
import { pen } from './quads'
import { bakeMapArt, createGrid, type MapArt } from '../themes/bake'
import { bakeAhead, isBaking, keepBakes, returnBake, takeBake, type BakeJob } from './bakeAhead'
import { drawBreeze, mountBreeze } from './breeze'
import { mountProps, drawProps } from './props'
import { mountGarland, drawGarland } from './garland'
import { mountFlyover, drawFlyover } from './flyover'
import type { Frame } from './atlas'
import { FRAMES, FX, emit } from './fx'
import { setWeatherGrid } from './weather'
import { addToScenery, mountScenery, type PlaceInScene } from './scenery'
import { drawScoreboard, mountScoreboard } from './scoreboard'
import { drawSea, mountSea } from './sea'
import { mountCheese, drawCheese } from './cheese'
import { mountOven, drawOven } from './oven'
import { drawStands, mountStands } from './stands'
import { drawTerrain, mountTerrain } from './terrain'
import { setLightGrid } from './lights'
import { setShadowGrid } from './shadows'
import { onRigContact, setRigGrid } from './rig'

const ITEM_BOB = 1.5
const ITEM_GLOW = 43

export interface Scene {
    themeId?: string
    text?: string
}

interface ItemSprite extends Point {
    item: Item
    frame: Frame
    width: number
    height: number
    anchorX: number
    anchorY: number
    sways: boolean
    color: number
    phase: number
    active: boolean
}

const itemSprites: ItemSprite[] = []
let rendering = false
let mounted: { job: BakeJob; art: MapArt } | null = null
let gear: Gear

onDensityChange(() => {
    if (!rendering && Map.getCols()) renderMap()
})

export function renderMap() {
    rendering = true
    recalcCamera()
    rendering = false
    for (const child of tiles.removeChildren())
        child.destroy({ texture: true, textureSource: true })
    itemSprites.length = 0

    const density = getView().density
    const started = performance.now()
    const grid = createMapGrid()
    const seed = mapSeed(grid)
    setLightGrid(grid)
    setEffectGrid(grid)
    setShadowGrid(grid)
    setRigGrid(grid)
    backdrop.visible = !theme.solidBackdrop
    if (theme.bakeCombatArt) {
        prepareInventory()
        prepareEffects()
        renderer.texture.bind(gearFor(density).textures.weapon1)
    }
    onRigContact(contactDust)
    const job = bakeJob({ themeId: theme.id })
    const ahead = takeBake(job)
    const art = ahead ?? bakeMapArt(theme, grid, seed, density, isLargeMap())
    const { canvas, live } = art
    mountProps(tiles, grid, live)
    mountGarland(live.bulbs)
    const sprite = new PIXI.Sprite(canvasTexture(canvas))
    sprite.scale.set(1 / density)
    tiles.addChildAt(sprite, 0)
    mountScenery(live.scenery ?? [], grid.cols * grid.tileW, grid.rows * grid.tileH)
    mountBreeze(tiles, grid, live)
    mountOven(tiles, live.oven)
    mountCheese(tiles, live.cheese)
    mountSea(tiles, grid, live)
    const place: PlaceInScene = live.scenery
        ? addToScenery
        : (node) => tiles.addChildAt(node, tiles.getChildIndex(sprite) + 1)
    setWeatherGrid(grid, seed, live, itemSprites, place)
    mountStands(live.stands ?? [], grid, place)
    mountScoreboard(live.scoreboard, live.scenery ? null : grid, density, place)
    mountTerrain(grid, density)
    mountFlyover(tiles, grid, live.flyover, sprite.texture)
    if (mounted) returnBake(mounted.job, mounted.art)
    mounted = { job, art }
    console.info(
        `[map] ${ahead ? 'mounted' : 'baked'} ${canvas.width}x${canvas.height} (x${density}) in ${Math.round(performance.now() - started)} ms`,
    )

    gear = gearFor(density)
    for (const item of Map.getItems()) itemSprites.push(itemSprite(item, gear))
}

export function updateItemSprites() {
    drawProps()
    drawBreeze(itemSprites)
    drawGarland()
    drawFlyover()
    drawStands()
    drawSea()
    drawOven()
    drawCheese()
    drawScoreboard()
    drawTerrain()
    drawItems()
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

function itemSprite(item: Item, { weapons, items, frames }: Gear): ItemSprite {
    const { effect } = item
    const isWeapon = effect.kind === 'weapon'
    const id = item.type as ItemId
    const { canvas, density, pivot } = isWeapon ? weapons[effect.weaponId] : items[id]
    const width = canvas.width / density
    const height = canvas.height / density
    return {
        item,
        x: (item.col + 0.5) * PhysicsConstants.TILE_W,
        y: (item.row + 0.5) * PhysicsConstants.TILE_H,
        frame: isWeapon ? frames[`weapon${effect.weaponId}`] : frames[id],
        width,
        height,
        anchorX: isWeapon ? 0.5 : pivot.x / width,
        anchorY: isWeapon ? 0.5 : pivot.y / height,
        sways: id === 'boost' || id === 'health100',
        color: (isWeapon ? theme.fx.muzzle[effect.weaponId]?.color : theme.fx.item[id]) ?? 0xffffff,
        phase: (item.col * 7 + item.row * 13) % 10,
        active: item.active,
    }
}

function drawItems() {
    const t = clockNow() / 1000
    items.clear()
    items.use(FX.glow.source)
    pen.anchorX = pen.anchorY = 0.5
    pen.rotation = 0
    for (let i = 0; i < itemSprites.length; i++) {
        const entry = itemSprites[i]
        if (entry.item.active !== entry.active) {
            entry.active = entry.item.active
            if (entry.active) respawnFlash(entry)
        }
        if (!entry.active) continue
        const wave = Math.sin(t * 2.2 + entry.phase)
        pen.x = entry.x
        pen.y = entry.y
        pen.width = pen.height = ITEM_GLOW + wave * 2
        pen.alpha = 0.72 + wave * 0.09
        items.quad(FRAMES.glow, entry.color, true)
    }
    items.use(gear.source)
    pen.alpha = 1
    for (let i = 0; i < itemSprites.length; i++) {
        const entry = itemSprites[i]
        if (!entry.active) continue
        pen.x = entry.x
        pen.y = entry.y + Math.sin(t * 2.2 + entry.phase) * ITEM_BOB
        pen.width = entry.width
        pen.height = entry.height
        pen.anchorX = entry.anchorX
        pen.anchorY = entry.anchorY
        pen.rotation = entry.sways ? Math.sin(t * 1.3) * 0.15 : 0
        items.quad(entry.frame, 0xffffff, false)
    }
    items.upload()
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
