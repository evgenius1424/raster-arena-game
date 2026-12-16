import * as PIXI from 'pixi.js'
import { createPixelPipeline } from '../render/pipeline'

const SIZE = 256
const SPEED = 9

let current: PIXI.Application | null = null

export async function mountPanTest(host: HTMLElement) {
    current?.destroy(true)
    const app = new PIXI.Application()
    await app.init({
        width: 640,
        height: 360,
        background: 0x07080d,
        antialias: false,
        autoStart: false,
        preference: 'webgl',
    })
    current = app
    host.append(app.canvas)

    const worldRoot = new PIXI.Container()
    const world = new PIXI.Container()
    worldRoot.addChild(world)
    world.addChild(checker())
    const pipeline = createPixelPipeline(app.renderer, app.stage, worldRoot, {
        width: 640,
        height: 360,
    })

    const meta = document.createElement('div')
    meta.className = 'meta'
    meta.textContent = 'checker should stay crisp, no doubled or blurred pixels while panning'
    host.append(meta)

    const start = performance.now()
    const tick = () => {
        if (current !== app) return
        const t = (performance.now() - start) / 1000
        pipeline.render(
            world,
            Math.sin(t * 0.7) * SPEED * 4 + 20.37 * t,
            Math.cos(t * 0.5) * SPEED * 2,
        )
        app.renderer.render(app.stage)
        requestAnimationFrame(tick)
    }
    tick()
}

function checker() {
    const g = new PIXI.Graphics()
    for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE * 2; x++) {
            if ((x + y) % 2 === 0) g.rect(x, y, 1, 1)
        }
    }
    g.fill(0xe6ecf7)
    g.rect(0, 0, SIZE * 2, SIZE).stroke({ color: 0xff8f2e, width: 1, alignment: 0 })
    return g
}
