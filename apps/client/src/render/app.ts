import * as PIXI from 'pixi.js'
import { Assets } from 'pixi.js'
import { activeTheme } from '../themes/active'
import { Quads } from './quads'

export { activeTheme as theme }
const app = await initApp()
export const { renderer, stage } = app

export const backdrop = new PIXI.Container()
export const world = new PIXI.Container({ isRenderGroup: true })
stage.addChild(backdrop, world)

export const weather = new Quads(1024)
export const shadows = new Quads(64)
export const scenery = new PIXI.Container()
export const depth = new PIXI.Container()
export const tiles = new PIXI.Container()
export const garland = new Quads(1024)
export const ragdolls = new Quads(256)
export const items = new Quads(256)
export const fxSmoke = new Quads(2048)
export const fxLight = new Quads(4096)
export const trails = new Quads(512)
export const projectiles = new Quads(256)
export const entities = new Quads(1024)
export const terrain = new PIXI.Container()
export const liquid = new PIXI.Container()
export const fxGlow = new Quads(2048)
export const beams = new Quads(1024)

world.addChild(
    scenery,
    depth,
    tiles,
    terrain,
    garland,
    weather,
    shadows,
    fxLight,
    ragdolls,
    items,
    fxSmoke,
    trails,
    projectiles,
    entities,
    liquid,
    fxGlow,
    beams,
)

async function initApp() {
    try {
        Object.defineProperty(Navigator.prototype, 'gpu', {
            get: () => undefined,
            configurable: true,
        })
    } catch {}

    // The game reads the pointer itself. Pixi would fire a pointer event at the page every frame.
    PIXI.extensions.remove(PIXI.EventSystem, PIXI.DOMPipe, PIXI.AccessibilitySystem)
    await Assets.init({ skipDetections: true })

    const app = new PIXI.Application<PIXI.WebGLRenderer>()
    try {
        await app.init({
            width: innerWidth,
            height: innerHeight,
            background: activeTheme.clearColor,
            autoDensity: true,
            resolution: Math.min(devicePixelRatio || 1, 3),
            antialias: true,
            autoStart: false,
            preference: 'webgl',
            skipExtensionImports: true,
        })
    } catch (err) {
        console.error(`renderer init failed: ${err instanceof Error ? err.message : err}`)
        throw err
    }

    app.canvas.style.display = 'block'
    document.getElementById('game')?.appendChild(app.canvas)
    return app
}
