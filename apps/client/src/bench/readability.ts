import { createGrid, bakeMapArt } from '../themes/bake'
import { getTheme } from '../themes'
import { measureReadability } from '../themes/readability'

const DENSITY = 2

export function measureTheme(themeId: string, text: string, seed: number) {
    const theme = getTheme(themeId)
    const grid = createGrid(text, 32, 16)
    const width = grid.cols * grid.tileW
    const height = grid.rows * grid.tileH
    const { canvas, live } = bakeMapArt(theme, grid, seed, DENSITY, false)
    const art = (canvas as HTMLCanvasElement).getContext('2d')!
    if (live.sea) {
        const { mirror, x, y, width: w, height: h } = live.sea
        art.globalCompositeOperation = 'destination-over'
        art.drawImage(mirror, x * DENSITY, y * DENSITY, w * DENSITY, h * DENSITY)
    }
    if (live.behindTiles) art.globalCompositeOperation = 'destination-over'
    // Include the flexible parts of the masonry at rest before downsampling.
    if (live.breeze) {
        art.setTransform(DENSITY, 0, 0, DENSITY, 0, 0)
        for (const piece of live.behindTiles ? live.breeze.toReversed() : live.breeze) {
            if (piece.kind === 'warmth' || piece.kind === 'dome' || piece.kind === 'fire') continue
            const w = piece.canvas.width / DENSITY,
                h = piece.canvas.height / DENSITY
            art.drawImage(piece.canvas, piece.x - w / 2, piece.y - piece.pin, w, h)
        }
    }
    const picture = document.createElement('canvas')
    picture.width = width
    picture.height = height
    const ctx = picture.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.fillStyle = `#${theme.clearColor.toString(16).padStart(6, '0')}`
    ctx.fillRect(0, 0, width, height)
    if (!theme.solidBackdrop) ctx.drawImage(theme.background(width, height, 1), 0, 0)
    ctx.drawImage(canvas, 0, 0, width, height)
    const result = measureReadability(grid, ctx.getImageData(0, 0, width, height).data)
    return { result, squint: squintAt(picture) }
}

function squintAt(picture: HTMLCanvasElement) {
    const ctx = picture.getContext('2d')!
    ctx.filter = 'grayscale(1) blur(5px)'
    ctx.drawImage(picture, 0, 0)
    return picture.toDataURL('image/png')
}
