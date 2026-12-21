export const materials = {
    foundry: ['steel', 'concrete', 'glass', 'rubber'],
    wizard: ['stone', 'wood', 'iron'],
}

export function materialAt(theme, col, row) {
    const band = (Math.floor(col / 2) + row * 5) % 13
    const list = materials[theme]
    return list[band < list.length ? band : 0]
}

export function paintInserts(ctx, map, theme) {
    const { tileW: w, tileH: h } = map
    for (let row = 0; row < map.rows; row++)
        for (let col = 0; col < map.cols; col++) {
            if (!map.solid(col, row)) continue
            const kind = materialAt(theme, col, row)
            if (kind === materials[theme][0]) continue
            const x = col * w,
                y = row * h
            ctx.fillStyle = base[kind]
            ctx.fillRect(x + 1, y + 2, w - 2, h - 3)
            ctx.fillStyle = detail[kind]
            if (kind === 'glass') {
                ctx.beginPath()
                ctx.moveTo(x + 2, y + h - 5)
                ctx.lineTo(x + w - 5, y + 2)
                ctx.lineTo(x + w - 2, y + 2)
                ctx.lineTo(x + 2, y + h - 2)
                ctx.fill()
            } else if (kind === 'concrete') {
                for (let i = 0; i < 12; i++)
                    ctx.fillRect(
                        x + 2 + ((i * 7 + row) % (w - 4)),
                        y + 2 + ((i * i + col + i) % (h - 4)),
                        1,
                        1,
                    )
            } else if (kind === 'iron') {
                ctx.fillRect(x + 2, y + 2, w - 4, 1)
                ctx.fillRect(x + 3, y + h - 5, 2, 2)
                ctx.fillRect(x + w - 5, y + h - 5, 2, 2)
            } else if (kind === 'wood') {
                for (let i = 3; i < h - 1; i += 4) ctx.fillRect(x + 1, y + i, w - 2, 1)
                ctx.fillRect(x + 4, y + 5, 5, 1)
            } else for (let i = 3; i < w - 1; i += 3) ctx.fillRect(x + i, y + 2, 1, h - 4)
        }
}

const base = {
    glass: '#326079',
    concrete: '#666973',
    rubber: '#21242c',
    wood: '#78503b',
    iron: '#363746',
}
const detail = {
    glass: '#6297a8',
    concrete: '#454852',
    rubber: '#393d47',
    wood: '#4a3027',
    iron: '#92909a',
}
