import * as PIXI from 'pixi.js'

export function bufferToTexture(buffer) {
    const canvas = document.createElement('canvas')
    canvas.width = buffer.width
    canvas.height = buffer.height
    const ctx = canvas.getContext('2d')
    ctx.putImageData(new ImageData(buffer.toRGBA(), buffer.width, buffer.height), 0, 0)
    const texture = PIXI.Texture.from(canvas)
    texture.source.scaleMode = 'nearest'
    return texture
}
