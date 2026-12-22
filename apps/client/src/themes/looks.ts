import { createArt } from './canvas'
import type { Art, CharacterArt, Point } from './types'

type Ctx = CanvasRenderingContext2D
type Fill = string | CanvasGradient
type LookPart = 'gear' | 'hair' | 'hairTip' | 'head' | 'torso'
type Limb = (typeof LIMBS)[number]

export interface PartDraw {
    size: [number, number]
    pivot: Point
    at?: Point
    draw(pen: LookPen): void
}

export interface LookDraw extends Partial<Record<LookPart, PartDraw>> {
    girth: number
    head: PartDraw
    torso: PartDraw
}

export interface LookPen {
    ctx: Ctx
    skin: string
    density: number
    shape(path: string, fill: Fill, width?: number): void
    line(path: string, color: string, width?: number): void
    disc(x: number, y: number, r: number, fill: Fill, width?: number): void
}

const LIMBS = ['upperArm', 'foreArm', 'thigh', 'shin'] as const
const LOOK_PARTS: LookPart[] = ['gear', 'hair', 'hairTip', 'head', 'torso']

export function drawLook(
    look: LookDraw,
    limbs: Record<Limb, Art>,
    skin: string,
    ink: string,
    density: number,
): CharacterArt {
    const parts: Partial<Record<LookPart | Limb, Art>> = {}
    for (const name of LOOK_PARTS) {
        const part = look[name]
        if (part) parts[name] = drawPart(part, skin, ink, density)
    }
    for (const name of LIMBS) parts[name] = widen(limbs[name], look.girth)
    return parts as CharacterArt
}

function drawPart({ size, pivot, at, draw }: PartDraw, skin: string, ink: string, density: number) {
    const { canvas, ctx } = createArt(size[0], size[1], density)
    ctx.translate(pivot.x, pivot.y)
    draw(createPen(ctx, skin, ink, density))
    return { canvas, density, pivot, at }
}

function createPen(ctx: Ctx, skin: string, ink: string, density: number): LookPen {
    const paint = (path: Path2D, fill: Fill, width: number) => {
        ctx.fillStyle = fill
        ctx.fill(path)
        if (!width) return
        ctx.strokeStyle = ink
        ctx.lineWidth = width
        ctx.stroke(path)
    }
    return {
        ctx,
        skin,
        density,
        shape: (path, fill, width = 0.75) => paint(new Path2D(path), fill, width),
        line(path, color, width = 0.7) {
            ctx.strokeStyle = color
            ctx.lineWidth = width
            ctx.stroke(new Path2D(path))
        },
        disc(x, y, r, fill, width = 0.75) {
            const path = new Path2D()
            path.arc(x, y, r, 0, Math.PI * 2)
            paint(path, fill, width)
        },
    }
}

function widen(art: Art, girth: number): Art {
    const width = art.canvas.width / art.density
    const height = art.canvas.height / art.density
    const { canvas, ctx } = createArt(width * girth, height, art.density)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(art.canvas, 0, 0, width * girth, height)
    return { canvas, density: art.density, pivot: { x: art.pivot.x * girth, y: art.pivot.y } }
}
