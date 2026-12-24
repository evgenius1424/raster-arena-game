import * as PIXI from 'pixi.js'
import { Assets } from 'pixi.js'
import { activeTheme } from '../themes/active'

export { activeTheme as theme }
const app = await initApp()
export const { renderer, stage } = app

export const backdrop = new PIXI.Container()
export const world = new PIXI.Container()
stage.addChild(backdrop, world)

export const weather = new PIXI.Container()
export const shadows = new PIXI.Container()
export const scenery = new PIXI.Container()
export const tiles = new PIXI.Container()
export const garland = new PIXI.Container()
export const ragdolls = new PIXI.Container()
export const items = new PIXI.Container()
export const fxSmoke = new PIXI.Container()
export const fxLight = new PIXI.Container()
export const projectiles = new PIXI.Container()
export const entities = new PIXI.Container()
export const terrain = new PIXI.Container()
export const liquid = new PIXI.Container()
export const fxGlow = new PIXI.Container()
export const beams = new PIXI.Graphics()
export const aimLine = new PIXI.Graphics()

beams.blendMode = 'add'
world.addChild(
    scenery,
    tiles,
    terrain,
    garland,
    weather,
    shadows,
    fxLight,
    ragdolls,
    items,
    fxSmoke,
    projectiles,
    entities,
    liquid,
    fxGlow,
    beams,
    aimLine,
)

async function initApp() {
    try {
        Object.defineProperty(Navigator.prototype, 'gpu', {
            get: () => undefined,
            configurable: true,
        })
    } catch {}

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
