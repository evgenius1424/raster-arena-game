import { surfaces } from './grid'

export const materials = {
    foundry: ['steel', 'concrete', 'glass', 'rubber'],
    wizard: ['stone', 'wood', 'iron'],
    noir: ['brick', 'concrete', 'iron'],
    christmas: ['brick', 'gingerbread', 'ice'],
    sakura: ['stone', 'lacquer', 'bamboo'],
    palekh: ['log', 'painted', 'glazed'],
}

const cache = new WeakMap()

// Walls keep the theme's base material. Each thin platform is built from one material end to end.
export function materialAt(map, theme, col, row) {
    let byTheme = cache.get(map)
    if (!byTheme) cache.set(map, (byTheme = {}))
    const tiles = (byTheme[theme] ??= assign(map, theme))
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
        const width = (run.to - run.from + 1) * w
        fill(ctx, 'rgba(8,10,19,.32)', 1, h - 3, width - 2, 2)
        ctx.restore()
    }
}

const paint = {
    wood(ctx, w, h) {
        fill(ctx, '#78503b', 1, 2, w - 2, h - 3)
        for (let y = 6; y < h - 1; y += 5) fill(ctx, '#4a3027', 1, y, w - 2, 1)
        for (let x = 21; x < w - 8; x += 27) fill(ctx, '#4a3027', x, 2 + ((x * 5) % 2) * 5, 1, 5)
        for (let x = 8; x < w - 13; x += 19) fill(ctx, '#97674a', x, 4 + (x % 8), 6, 1)
        bands(ctx, w, h, '#363746', '#92909a')
    },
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
    lacquer(ctx, w, h) {
        fill(ctx, '#983a31', 1, 2, w - 2, h - 3)
        fill(ctx, '#c05a48', 1, 4, w - 2, 1.4)
        fill(ctx, '#6d2529', 1, h - 5, w - 2, 3)
        for (let x = 32; x < w - 8; x += 32) {
            fill(ctx, '#3a2130', x - 3, 2, 6, h - 3)
            fill(ctx, '#d9ab5c', x - 1, 7, 2, 2)
        }
        for (const x of [1, w - 8]) {
            fill(ctx, '#b98743', x, 2, 7, h - 3)
            fill(ctx, '#f0cf8a', x + 1, 5, 5, 1)
            fill(ctx, '#7d5530', x + 1, h - 5, 5, 1)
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
    painted(ctx, w, h) {
        fill(ctx, '#1b1016', 1, 2, w - 2, h - 3)
        for (let x = 1; x < w - 1; x++) {
            const y = h / 2 + 0.5 + Math.sin((x * Math.PI) / 16) * 2.6
            fill(ctx, '#d99a34', x, y, 1, 1.2)
        }
        for (let x = 8; x < w - 4; x += 16) {
            const side = (x >> 4) % 2 ? -1 : 1
            const y = h / 2 + 1 - side * 1.6
            fill(ctx, '#c8372a', x - 2, y - 1.6, 4, 3.2)
            fill(ctx, '#c8372a', x - 1.3, y - 2.2, 2.6, 4.4)
            fill(ctx, '#ff8a5e', x - 1.2, y - 1.4, 1, 1)
            fill(ctx, '#e8b44a', x + 4.4, y + side * 0.6 - 0.8, 3.6, 1.6)
            fill(ctx, '#4f9458', x - 7, y + side * 0.6 - 0.8, 3, 1.6)
        }
        fill(ctx, '#b5382a', 1, h - 4, w - 2, 1.4)
        bands(ctx, w, h, '#c08a2e', '#ffe19a')
    },
    glazed(ctx, w, h) {
        fill(ctx, '#17595e', 1, 2, w - 2, h - 3)
        for (let x = 0; x < w; x += 16) {
            fill(ctx, '#23828a', x + 1, 3, 14, h - 5)
            fill(ctx, '#5fc0bd', x + 1, 3, 14, 0.9)
            fill(ctx, '#e8dcbc', x + 6.8, 5, 2.4, h - 9)
            fill(ctx, '#e8dcbc', x + 4.6, h / 2 - 0.8, 6.8, 2.4)
            fill(ctx, '#d9963a', x + 6.8, h / 2 - 0.8, 2.4, 2.4)
            for (const [dx, dy] of [
                [2, 4.6],
                [12.4, 4.6],
                [2, h - 5],
                [12.4, h - 5],
            ])
                fill(ctx, '#d9963a', x + dx, dy, 1.6, 1.6)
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
    glass(ctx, w, h) {
        fill(ctx, '#2b5068', 1, 2, w - 2, h - 3)
        fill(ctx, '#6297a8', 1, 2, w - 2, 1)
        fill(ctx, '#43768a', 4, h - 5, w - 8, 2)
        for (let x = 6; x < w - 15; x += 37) {
            for (let y = 3; y < h - 5; y++) {
                fill(ctx, '#46778e', x + h - y - 5, y, 4, 1)
                fill(ctx, '#6594a5', x + h - y + 1, y, 1, 1)
            }
        }
        bands(ctx, w, h, '#2b3242', '#59657c')
    },
    rubber(ctx, w, h) {
        fill(ctx, '#292c35', 1, 2, w - 2, h - 3)
        for (let x = 4; x < w - 3; x += 4) fill(ctx, '#444954', x, 4, 1, h - 7)
        fill(ctx, '#727683', 1, 2, w - 2, 1)
        bands(ctx, w, h, '#4e5360', '#a0a4ad')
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
