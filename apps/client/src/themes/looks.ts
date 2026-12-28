import { createArt, hGradient, rgba, shade } from './canvas'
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
    limbs: Record<Limb, Art> & { boot?: Art },
    skin: string,
    ink: string,
    density: number,
): CharacterArt {
    const parts: Partial<Record<LookPart | Limb | 'boot', Art>> = {}
    for (const name of LOOK_PARTS) {
        const part = look[name]
        if (part) parts[name] = drawPart(part, skin, ink, density)
    }
    for (const name of LIMBS) parts[name] = widen(limbs[name], look.girth)
    if (limbs.boot) parts.boot = widen(limbs.boot, look.girth)
    return parts as CharacterArt
}

export function limb(w: number, h: number, density: number, draw: (ctx: Ctx) => void): Art {
    const pivot = { x: w / 2 - (w > 16 ? 1.4 : 0), y: 6 }
    const { canvas, ctx } = createArt(w, h, density)
    ctx.translate(pivot.x, pivot.y)
    draw(ctx)
    return { canvas, pivot, density }
}

export function tube(ctx: Ctx, color: string, half: number) {
    return hGradient(ctx, -half, half, [
        [0, shade(color, -0.42)],
        [0.55, color],
        [1, shade(color, 0.12)],
    ])
}

export function inkPen(ink: string) {
    return {
        shape(ctx: Ctx, fill: Fill, path: string, width = 1) {
            const p = new Path2D(path)
            ctx.fillStyle = fill
            ctx.fill(p)
            ctx.strokeStyle = ink
            ctx.lineWidth = width
            ctx.stroke(p)
        },
        line(ctx: Ctx, color: string, path: string, width = 0.8) {
            ctx.strokeStyle = color
            ctx.lineWidth = width
            ctx.stroke(new Path2D(path))
        },
    }
}

export function resizeLook<T extends LookDraw>(look: T, head: number, torso: number, gear = 1): T {
    return {
        ...look,
        head: scalePart(look.head, head, head),
        hair: look.hair && scalePart(look.hair, head, head),
        hairTip: look.hairTip && scalePart(look.hairTip, head, head),
        torso: scalePart(look.torso, torso, 1),
        gear: look.gear && scalePart(look.gear, gear, gear),
    }
}

export function dim({ canvas }: Art, ink: string, amount: number) {
    const ctx = canvas.getContext('2d') as Ctx
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = rgba(ink, amount)
    ctx.fillRect(0, 0, canvas.width, canvas.height)
}

function scalePart({ size, pivot, at, draw }: PartDraw, x: number, y: number): PartDraw {
    return {
        size: [size[0] * x, size[1] * y],
        pivot: { x: pivot.x * x, y: pivot.y * y },
        at: at && { x: at.x * x, y: at.y * y },
        draw(pen) {
            pen.ctx.scale(x, y)
            draw(pen)
        },
    }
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
