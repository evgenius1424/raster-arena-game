import { surfaces } from './grid'
import type { SolidGrid } from './types'

type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

export const materials: Record<string, string[]> = {
    foundry: ['steel', 'hazard', 'furnace', 'pipes'],
    wizard: ['stone', 'root', 'moonsilver', 'books'],
    noir: ['brick', 'concrete', 'iron'],
    christmas: ['brick', 'gingerbread', 'ice'],
    sakura: ['stone', 'lacquer', 'bamboo', 'indigo'],
    folklore: ['stone', 'madder', 'malachite', 'walnut'],
    fortissimo: ['walnut', 'keys', 'damask', 'spruce'],
    wedding: ['sponge', 'fondant', 'macarons', 'chocolate'],
    buzzer: ['brick'],
    pizza: ['pie', 'majolica', 'box', 'marble'],
    coral: ['reef', 'nacre', 'timber', 'branches', 'mosaic'],
}

const cache = new WeakMap<SolidGrid, Record<string, Map<number, string>>>()

// Walls keep the theme's base material. Each thin platform is built from one material end to end.
export function materialAt(map: SolidGrid, theme: string, col: number, row: number) {
    let byTheme = cache.get(map)
    if (!byTheme) cache.set(map, (byTheme = {}))
    const tiles = (byTheme[theme] ??= assign(map, theme))
    return tiles.get(row * map.cols + col) ?? materials[theme][0]
}

export function paintPlatforms(
    ctx: CanvasRenderingContext2D,
    map: SolidGrid,
    theme: string,
    painters?: Record<string, Painter>,
) {
    const brushes = { ...paint, ...painters }
    const { tileW: w, tileH: h } = map
    for (const run of surfaces(map).platforms) {
        const kind = materialAt(map, theme, run.from, run.row)
        if (kind === materials[theme][0]) continue
        ctx.save()
        ctx.translate(run.from * w, run.row * h)
        brushes[kind](ctx, (run.to - run.from + 1) * w, h)
        const width = (run.to - run.from + 1) * w
        fill(ctx, 'rgba(8,10,19,.32)', 1, h - 3, width - 2, 2)
        ctx.restore()
    }
}

const paint: Record<string, Painter> = {
    gingerbread(ctx, w, h) {
        fill(ctx, '#8f5636', 1, 2, w - 2, h - 3)
        fill(ctx, '#6d3d2b', 1, h - 4, w - 2, 2)
        for (let i = 0; i < w / 5; i++)
            fill(ctx, '#a96d45', 3 + ((i * 29) % (w - 6)), 5 + ((i * 7) % (h - 9)), 1, 1)
        for (let x = 6; x < w - 5; x += 8) {
            const y = (x >> 3) % 2 ? h - 6 : h - 8
            fill(ctx, '#f3e3cf', x - 4, y, 4, 1.3)
            fill(ctx, '#f3e3cf', x, (x >> 3) % 2 ? h - 7 : h - 7, 4, 1.3)
        }
    },
    ice(ctx, w, h) {
        fill(ctx, '#3f7fb4', 1, 2, w - 2, h - 3)
        fill(ctx, '#5b9ccb', 1, 2, w - 2, h / 3)
        fill(ctx, '#2f6596', 1, h - 4, w - 2, 2)
        for (let x = 9; x < w - 12; x += 31) {
            for (let y = 6; y < h - 4; y++) {
                fill(ctx, '#9ed2ec', x + h - y, y, 3, 1)
                fill(ctx, '#7fbadd', x + h - y + 6, y, 1, 1)
            }
        }
    },
    bamboo(ctx, w, h) {
        fill(ctx, '#3c4630', 1, 2, w - 2, h - 3)
        for (const [i, y] of [3, 7.3, 11.6].entries()) {
            fill(ctx, '#8f9a56', 1, y, w - 2, 3.4)
            fill(ctx, '#c3c47e', 1, y + 0.5, w - 2, 0.9)
            for (let x = 9 + i * 8; x < w - 3; x += 23) {
                fill(ctx, '#5c683c', x, y, 1, 3.4)
                fill(ctx, '#dcd9a0', x + 1, y, 0.8, 3.4)
            }
        }
        for (let x = 16; x < w; x += 32) {
            fill(ctx, '#4a3a34', x - 2.4, 2, 4.8, h - 3)
            fill(ctx, '#8d6f55', x - 1.4, 2, 0.9, h - 3)
            fill(ctx, '#8d6f55', x + 0.6, 2, 0.9, h - 3)
        }
    },
    iron(ctx, w, h) {
        fill(ctx, '#363746', 1, 2, w - 2, h - 3)
        fill(ctx, '#232331', 1, 5, w - 2, 2)
        fill(ctx, '#858492', 1, 2, w - 2, 1)
        for (let x = 5; x < w - 4; x += 11) fill(ctx, '#92909a', x, h - 6, 2, 2)
    },
    concrete(ctx, w, h) {
        fill(ctx, '#5c5f69', 1, 2, w - 2, h - 3)
        fill(ctx, '#86878e', 1, 2, w - 2, 1)
        for (let i = 0; i < w / 3; i++)
            fill(ctx, '#474a54', 2 + ((i * 17) % (w - 4)), 3 + ((i * i + i) % (h - 5)), 1, 1)
        for (let x = 32; x < w; x += 32) fill(ctx, '#474a54', x, 2, 1, h - 3)
    },
}

function assign(map: SolidGrid, theme: string) {
    const list = materials[theme]
    const tiles = new Map<number, string>()
    for (const run of surfaces(map).platforms) {
        const kind = list[(run.row * 5 + run.from * 3) % (list.length * 2 - 1)]
        if (kind) for (let c = run.from; c <= run.to; c++) tiles.set(run.row * map.cols + c, kind)
    }
    return tiles
}

function fill(
    ctx: CanvasRenderingContext2D,
    color: string,
    x: number,
    y: number,
    w: number,
    h: number,
) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
}
