export interface AtlasInput {
    id: string
    width: number
    height: number
}

export interface AtlasRect extends AtlasInput {
    x: number
    y: number
}

export interface AtlasLayout {
    width: number
    height: number
    rects: Map<string, AtlasRect>
}

export function packAtlas(items: AtlasInput[], maxWidth = 1024, padding = 1): AtlasLayout {
    const sorted = [...items].sort((a, b) => b.height - a.height || b.width - a.width)
    const rects = new Map<string, AtlasRect>()
    let x = padding
    let y = padding
    let shelf = 0
    let width = 0
    for (const item of sorted) {
        if (item.width + padding * 2 > maxWidth)
            throw new Error(`Sprite ${item.id} is wider than the atlas`)
        if (x + item.width + padding > maxWidth) {
            x = padding
            y += shelf + padding
            shelf = 0
        }
        rects.set(item.id, { ...item, x, y })
        x += item.width + padding
        shelf = Math.max(shelf, item.height)
        width = Math.max(width, x)
    }
    return { width: nextPow2(width), height: nextPow2(y + shelf + padding), rects }
}

function nextPow2(v: number) {
    let p = 1
    while (p < v) p <<= 1
    return p
}
