import * as PIXI from 'pixi.js'
import { Assets } from 'pixi.js'
import { Console } from '../core/helpers'
import { getTheme } from '../themes'

export const theme = getTheme(new URLSearchParams(location.search).get('theme'))
export const app = await initApp()
export const { renderer, stage } = app

export const worldRoot = new PIXI.Container()
export const farLayer = new PIXI.Container()
export const world = new PIXI.Container()
worldRoot.addChild(farLayer, world)
stage.visible = false

export const tiles = new PIXI.Container()
export const smokeLayer = new PIXI.Container()
export const items = new PIXI.Container()
export const projectiles = new PIXI.Container()
export const explosionsLayer = new PIXI.Container()
export const aimLine = new PIXI.Graphics()
export const railLines = new PIXI.Graphics()
export const shaftLines = new PIXI.Graphics()
export const bulletImpacts = new PIXI.Graphics()
export const gauntletSparks = new PIXI.Graphics()

world.addChild(tiles)
world.addChild(smokeLayer)
world.addChild(projectiles)
world.addChild(items)
world.addChild(explosionsLayer)
world.addChild(aimLine)
world.addChild(railLines)
world.addChild(shaftLines)
world.addChild(bulletImpacts)
world.addChild(gauntletSparks)

async function initApp() {
    try {
        Object.defineProperty(Navigator.prototype, 'gpu', {
            get: () => undefined,
            configurable: true,
        })
    } catch {}

    await Assets.init({ skipDetections: true })
    PIXI.TextureSource.defaultOptions.scaleMode = 'nearest'

    const app = new PIXI.Application()
    try {
        await app.init({
            width: innerWidth,
            height: innerHeight,
            background: theme.clearColor,
            autoDensity: true,
            resolution: Math.min(devicePixelRatio || 1, 3),
            antialias: false,
            autoStart: false,
            preference: 'webgl',
            skipExtensionImports: true,
        })
    } catch (err) {
        Console.writeText(`renderer init failed: ${err?.message ?? err}`)
        throw err
    }

    app.canvas.style.display = 'block'
    document.getElementById('game')?.appendChild(app.canvas)
    return app
}
