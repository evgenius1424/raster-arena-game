import * as PIXI from 'pixi.js'
import { scenery } from './app'
import { getView } from './camera'
import { canvasTexture } from './textures'
import type { SceneryLayer } from '../themes/types'

export type PlaceInScene = (node: PIXI.Container, depth: number) => void

let layers: { sprite: PIXI.Container; depth: number }[] = []
let size = { width: 0, height: 0 }

export function mountScenery(art: SceneryLayer[], width: number, height: number) {
    for (const child of scenery.removeChildren())
        child.destroy({ texture: true, textureSource: true })
    scenery.mask = null
    size = { width, height }
    layers = art.map(({ canvas, density, depth }) => {
        const sprite = new PIXI.Sprite(canvasTexture(canvas))
        sprite.scale.set(1 / density)
        scenery.addChild(sprite)
        return { sprite, depth }
    })
    if (!layers.length) return
    const frame = new PIXI.Graphics().rect(0, 0, width, height).fill(0xffffff)
    scenery.addChild(frame)
    scenery.mask = frame
}

export function addToScenery(node: PIXI.Container, depth: number, behind = false) {
    const at = layers.findLastIndex((layer) => layer.depth === depth)
    const next = behind ? 0 : 1
    scenery.addChildAt(node, scenery.getChildIndex(layers[at].sprite) + next)
    layers.splice(at + next, 0, { sprite: node, depth })
}

export function drawScenery() {
    if (!layers.length) return
    const view = getView()
    const x = (innerWidth / 2 - view.offsetX) / view.scale - size.width / 2
    const y = (innerHeight / 2 - view.offsetY) / view.scale - size.height / 2
    for (const { sprite, depth } of layers) sprite.position.set(x * (1 - depth), y * (1 - depth))
}
