import { surfaces } from './grid'

export const materials = {
    foundry: ['steel', 'concrete', 'glass', 'rubber'],
    wizard: ['stone', 'wood', 'iron'],
}

const cache = new WeakMap()

// Walls keep the theme's base material. Each thin platform is built from one material end to end.
export function materialAt(map, theme, col, row) {
    let tiles = cache.get(map)
    if (!tiles) cache.set(map, (tiles = assign(map, theme)))
    return tiles.get(row * map.cols + col) ?? materials[theme][0]
}

export function paintPlatforms(ctx, map, theme) {
    const { tileW: w, tileH: h } = map
    for (const run of surfaces(map).platforms) {
        const kind = materialAt(map, theme, run.from, run.row)
        if (kind === materials[theme][0]) continue
        ctx.save()
        ctx.translate(run.from * w, run.row * h)
        paint[kind](ctx, (run.to - run.from + 1) * w, h)
        ctx.restore()
    }
}

const paint = {
    wood(ctx, w, h) {
        fill(ctx, '#78503b', 1, 2, w - 2, h - 3)
        for (let y = 6; y < h - 1; y += 5) fill(ctx, '#4a3027', 1, y, w - 2, 1)
        for (let x = 21; x < w - 8; x += 27) fill(ctx, '#4a3027', x, 2 + ((x * 5) % 2) * 5, 1, 5)
        bands(ctx, w, h, '#363746', '#92909a')
    },
    iron(ctx, w, h) {
        fill(ctx, '#363746', 1, 2, w - 2, h - 3)
        fill(ctx, '#6d6c78', 1, 2, w - 2, 1)
        for (let x = 5; x < w - 4; x += 11) fill(ctx, '#92909a', x, h - 6, 2, 2)
    },
    concrete(ctx, w, h) {
        fill(ctx, '#5c5f69', 1, 2, w - 2, h - 3)
        for (let i = 0; i < w / 3; i++)
            fill(ctx, '#474a54', 2 + ((i * 17) % (w - 4)), 3 + ((i * i + i) % (h - 5)), 1, 1)
        for (let x = 32; x < w; x += 32) fill(ctx, '#474a54', x, 2, 1, h - 3)
    },
    glass(ctx, w, h) {
        fill(ctx, '#2b5068', 1, 2, w - 2, h - 3)
        fill(ctx, '#6297a8', 1, 2, w - 2, 1)
        fill(ctx, '#3f6f85', 4, 5, w - 8, 2)
        bands(ctx, w, h, '#2b3242', '#59657c')
    },
    rubber(ctx, w, h) {
        fill(ctx, '#21242c', 1, 2, w - 2, h - 3)
        for (let x = 4; x < w - 3; x += 4) fill(ctx, '#393d47', x, 3, 1, h - 6)
    },
}

function assign(map, theme) {
    const list = materials[theme]
    const tiles = new Map()
    for (const run of surfaces(map).platforms) {
        const kind = list[(run.row * 5 + run.from * 3) % (list.length * 2 - 1)]
        if (kind) for (let c = run.from; c <= run.to; c++) tiles.set(run.row * map.cols + c, kind)
    }
    return tiles
}

function bands(ctx, w, h, base, edge) {
    for (const x of [1, w - 5]) {
        fill(ctx, base, x, 2, 4, h - 3)
        fill(ctx, edge, x + 1, 4, 1, 1)
        fill(ctx, edge, x + 1, h - 5, 1, 1)
    }
}

function fill(ctx, color, x, y, w, h) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
}
