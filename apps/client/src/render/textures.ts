import * as PIXI from 'pixi.js'
import { blankCanvas } from '../themes/canvas'
import type { Art } from '../themes/types'

// WebKit uploads an ImageBitmap without premultiplied alpha, which turns soft glows into hard discs.
const COPIES_BITMAPS = navigator.vendor.startsWith('Apple')

export function canvasTexture(canvas: HTMLCanvasElement | ImageBitmap) {
    const texture = PIXI.Texture.from(uploadable(canvas))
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

function uploadable(picture: HTMLCanvasElement | ImageBitmap) {
    if (!COPIES_BITMAPS || !(picture instanceof ImageBitmap)) return picture
    const copy = blankCanvas(picture.width, picture.height)
    copy.getContext('2d')!.drawImage(picture, 0, 0)
    return copy
}
