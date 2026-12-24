import * as PIXI from 'pixi.js'
import type { Art } from '../themes/types'

export function canvasTexture(canvas: HTMLCanvasElement | ImageBitmap) {
    const texture = PIXI.Texture.from(canvas)
    texture.source.scaleMode = 'linear'
    return texture
}

export function artSprite(art: Art, texture = canvasTexture(art.canvas)) {
    const sprite = new PIXI.Sprite(texture)
    sprite.anchor.set(
        (art.pivot.x * art.density) / art.canvas.width,
        (art.pivot.y * art.density) / art.canvas.height,
    )
    sprite.scale.set(1 / art.density)
    return sprite
}
