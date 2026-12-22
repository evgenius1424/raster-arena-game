import { createArt } from './canvas'
import type { Art, WeaponArt } from './types'

export type Pen = ReturnType<typeof illustration>

interface WeaponDesign {
    width: number
    tall: number
    draw(pen: Pen): void
    sockets: Omit<WeaponArt, 'canvas' | 'density'>
}

const WEAPON_HEIGHT = 20
const MUZZLE_Y = 10
const GRIP_Y = 12

export function illustration(w: number, h: number, density: number, ink: string) {
    const { canvas, ctx } = createArt(w, h, density)
    function shape(path: string, fill: string, edge = ink, width = 1) {
        const p = new Path2D(path)
        ctx.fillStyle = fill
        ctx.fill(p)
        stroke(p, edge, width)
    }
    function line(path: string, color: string, width = 1) {
        stroke(new Path2D(path), color, width)
    }
    function stroke(p: Path2D, color: string, width: number) {
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke(p)
    }
    function disc(x: number, y: number, r: number, color: string, edge = ink) {
        const p = new Path2D()
        p.arc(x, y, r, 0, Math.PI * 2)
        ctx.fillStyle = color
        ctx.fill(p)
        stroke(p, edge, 1)
    }
    return { canvas, shape, line, disc }
}

export function collection<K extends string>(
    ink: string,
    specs: Record<K, [number, number, (pen: Pen) => void]>,
) {
    return cached((id: K, density: number): Art => {
        const [w, h, draw] = specs[id]
        const pen = illustration(w, h, density, ink)
        draw(pen)
        return { canvas: pen.canvas, density, pivot: { x: w / 2, y: h / 2 } }
    })
}

export function armory(ink: string, arsenal: readonly WeaponDesign[]) {
    return cached((id: number, density: number): WeaponArt => {
        const spec = (arsenal[id] ?? arsenal[1])!
        const pen = illustration(spec.width, WEAPON_HEIGHT + 2 * spec.tall, density, ink)
        pen.canvas.getContext('2d')!.translate(0, spec.tall)
        spec.draw(pen)
        return { canvas: pen.canvas, density, ...spec.sockets }
    })
}

export function design(
    rear: number,
    length: number,
    front: number | null,
    draw: (pen: Pen) => void,
    { reach = 0, tall = 0 } = {},
): WeaponDesign {
    const rearGrip = { x: rear, y: tall + (front === null ? MUZZLE_Y : GRIP_Y) }
    const muzzle = { x: rear + length, y: tall + MUZZLE_Y }
    return {
        width: muzzle.x + 1 + reach,
        tall,
        draw,
        sockets: {
            pivot: rearGrip,
            rearGrip,
            frontGrip: front === null ? null : { x: front, y: tall + GRIP_Y },
            muzzle,
            reach,
        },
    }
}

function cached<K extends string | number, A>(make: (id: K, density: number) => A) {
    const cache = new Map<string, A>()
    return (id: K, density: number) => {
        const key = id + ':' + density
        let art = cache.get(key)
        if (!art) cache.set(key, (art = make(id, density)))
        return art
    }
}
