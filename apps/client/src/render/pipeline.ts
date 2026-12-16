import * as PIXI from 'pixi.js'

const TARGET_ROWS = 320
const BORDER = 1

export interface PipelineState {
    target: PIXI.RenderTexture | null
    scale: number
    viewW: number
    viewH: number
    cssScale: number
}

export function createPixelPipeline(
    renderer: PIXI.Renderer,
    stage: PIXI.Container,
    worldRoot: PIXI.Container,
    fixedSize: { width: number; height: number } | null = null,
) {
    const present = new PIXI.Sprite()
    stage.addChildAt(present, 0)

    const state: PipelineState = { target: null, scale: 1, viewW: 0, viewH: 0, cssScale: 1 }

    function resize() {
        const dpr = renderer.resolution
        const deviceH = (fixedSize?.height ?? innerHeight) * dpr
        const deviceW = (fixedSize?.width ?? innerWidth) * dpr
        state.scale = Math.max(1, Math.floor(deviceH / TARGET_ROWS))
        state.cssScale = state.scale / dpr
        state.viewW = deviceW / state.scale
        state.viewH = deviceH / state.scale
        const w = Math.ceil(state.viewW) + BORDER * 2
        const h = Math.ceil(state.viewH) + BORDER * 2
        if (!state.target || state.target.width !== w || state.target.height !== h) {
            state.target?.destroy(true)
            state.target = PIXI.RenderTexture.create({
                width: w,
                height: h,
                resolution: 1,
                scaleMode: 'nearest',
            })
            present.texture = state.target
        }
        present.scale.set(state.cssScale)
    }

    function render(world: PIXI.Container, left: number, top: number) {
        const ix = Math.floor(left)
        const iy = Math.floor(top)
        world.x = BORDER - ix
        world.y = BORDER - iy
        present.x = (-BORDER - (left - ix)) * state.cssScale
        present.y = (-BORDER - (top - iy)) * state.cssScale
        renderer.render({ container: worldRoot, target: state.target!, clear: true })
    }

    resize()
    return { state, resize, render, present }
}
