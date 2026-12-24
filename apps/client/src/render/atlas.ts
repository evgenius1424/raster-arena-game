import { Rectangle, Texture, type TextureSource } from 'pixi.js'
import { canvasTexture } from './textures'

export interface Frame {
    left: number
    top: number
    right: number
    bottom: number
}

export interface Atlas<Name extends string> {
    source: TextureSource
    frames: Record<Name, Frame>
    textures: Record<Name, Texture>
}

type Picture = HTMLCanvasElement | ImageBitmap

const GAP = 4

export function packAtlas<Name extends string>(
    pictures: Record<Name, Picture>,
    width: number,
): Atlas<Name> {
    const names = Object.keys(pictures) as Name[]
    const spots = shelve(names.map((name) => pictures[name]))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = Math.max(...spots.map((spot) => spot.y + spot.height)) + GAP
    const ctx = canvas.getContext('2d')!
    const { source } = canvasTexture(canvas)
    const frames = {} as Record<Name, Frame>
    const textures = {} as Record<Name, Texture>
    names.forEach((name, i) => {
        const spot = spots[i]
        drawPadded(ctx, pictures[name], spot)
        frames[name] = {
            left: spot.x / canvas.width,
            top: spot.y / canvas.height,
            right: (spot.x + spot.width) / canvas.width,
            bottom: (spot.y + spot.height) / canvas.height,
        }
        textures[name] = new Texture({ source, frame: spot })
    })
    return { source, frames, textures }

    function shelve(list: Picture[]) {
        let x = GAP
        let y = GAP
        let shelf = 0
        return list.map((picture) => {
            if (x + picture.width + GAP > width) {
                x = GAP
                y += shelf + GAP
                shelf = 0
            }
            const spot = new Rectangle(x, y, picture.width, picture.height)
            x += picture.width + GAP
            shelf = Math.max(shelf, picture.height)
            return spot
        })
    }
}

// Repeats the outer pixels, so linear filtering at the border never reads the gap.
function drawPadded(
    ctx: CanvasRenderingContext2D,
    picture: Picture,
    { x, y, width: w, height: h }: Rectangle,
) {
    ctx.drawImage(picture, 0, 0, w, 1, x, y - 1, w, 1)
    ctx.drawImage(picture, 0, h - 1, w, 1, x, y + h, w, 1)
    ctx.drawImage(picture, 0, 0, 1, h, x - 1, y, 1, h)
    ctx.drawImage(picture, w - 1, 0, 1, h, x + w, y, 1, h)
    ctx.drawImage(picture, x, y)
}
