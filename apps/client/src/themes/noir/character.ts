import { hashString } from '../../core/random'
import { createArt, hGradient, rgba, shade } from '../canvas'
import { drawLook } from '../looks'
import type { Art, CharacterArt, CharacterSizes } from '../types'

import { NOIR_LOOKS } from './looks'

export const NOIR_SIZES: CharacterSizes = {
    thigh: 11,
    shin: 11,
    torso: 13,
    upperArm: 7.5,
    foreArm: 7,
    neck: 1.5,
    hipY: 2,
    hipSpread: 1.9,
    shoulderSpread: 2.2,
    stride: 9,
    stepLift: 6,
}

const colors: Record<string, string> = {
    b: '#358aff',
    r: '#ff3547',
    white: '#f7f5ea',
    dk: '#b260ff',
    bn: '#ff9d27',
    nuker: '#21e88a',
}
const ink = '#10121b'
const rim = '#d4dce0'
type Ctx = CanvasRenderingContext2D

export function noirSkinColor(id: string) {
    return colors[id] ?? hueColor(hashString(id) % 360)
}

export function noirCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const variant = NOIR_LOOKS[look]
    const shadow = shade(skin, -0.76)
    const wool = shade(skin, -0.36)
    const silk = shade(skin, 0.22)
    function part(w: number, h: number, x: number, y: number, draw: (c: Ctx) => void): Art {
        const { canvas, ctx } = createArt(w, h, density)
        ctx.translate(x, y)
        draw(ctx)
        return { canvas, pivot: { x, y }, density }
    }
    function sleeve(c: Ctx) {
        shape(
            c,
            hGradient(c, -3, 3, [
                [0, shadow],
                [0.6, wool],
                [1, skin],
            ]),
            'M-3 -1 Q0 -4 3 -1 L2.3 8 L-2.5 8Z',
        )
        line(c, rim, 'M-2.5 0 L-1 -1.6 L1 -1.6')
    }
    const standard = {
        head: part(22, 19, 10, 16, (c) => {
            shape(c, '#b5876a', 'M-4 -9 L4 -8 L4 -5 L5.3 -3.4 L4 -3 L3.6 0 L-2 0 L-4 -3Z')
            shape(c, ink, 'M-4 -8 L4 -7 L4 -5 L0 -4 L-1 -1 L-4 -2Z')
            line(c, '#ffe7c0', 'M2 -4.6 L3.6 -4.9')
            shape(c, ink, 'M-5 -7 L-4 -13 Q-3 -15 0 -13.6 L4 -14 L5 -6Z')
            shape(c, skin, 'M-5 -10 L5 -9 L5 -6.5 L-5 -7Z', 0)
            line(c, silk, 'M-4 -10 L4 -9')
            shape(c, ink, 'M-9 -8 Q-1 -7 9 -7 L10 -5.7 Q-2 -5 -9 -7Z')
            line(c, rim, 'M-9 -8 L-5 -7.5 M-4.8 -10 L-4 -13.5 L-2 -14 L0 -13.5 L3 -14')
            shape(c, skin, 'M-5 -2 L4 -1 L3 2 L-4 2 L-7 -4Z')
            line(c, silk, 'M-4 -1 L3 0')
        }),
        torso: part(18, 23, 9, 18, (c) => {
            shape(
                c,
                hGradient(c, -6, 6, [
                    [0, shadow],
                    [0.55, wool],
                    [1, shadow],
                ]),
                'M-5 -13 L-6 -17 L1 -14 L5 -13 L4 -4 L6 3 L-6 3 L-4 -5Z',
            )
            shape(c, skin, 'M-5 -15 L0 -13 L3 -6 L-3 -11 L-1 -11Z', 0.5)
            line(c, rim, 'M-5 -12 L-6 -17 L-2 -15 M4 -11 L4 -6')
            shape(c, ink, 'M-4 -3 L4 -4 L4 -2 L-4 -1Z', 0)
            line(c, '#cfbda3', 'M1 -3 L3 -3.3')
        }),
        gear: part(23, 21, 10, 4, (c) => {
            shape(
                c,
                hGradient(c, -8, 8, [
                    [0, wool],
                    [0.45, shadow],
                    [0.8, wool],
                    [1, shadow],
                ]),
                'M0 -2 L8 0 L11 13 L3 12 L1 7 L0 14 L-9 12 Q-2 7 0 -2Z',
            )
            line(c, rim, 'M0 0 Q-2 8 -8 12 L-4 13')
            line(c, skin, 'M0 5 L-3 11')
        }),
        upperArm: part(10, 13, 5, 4, sleeve),
        foreArm: part(10, 15, 5, 4, (c) => {
            sleeve(c)
            shape(c, ink, 'M-2.7 5 L2.5 5 L2.6 9 L0 10 L-2.5 9Z')
            line(c, skin, 'M-2 4 L2 4')
        }),
        thigh: part(10, 17, 5, 4, (c) => {
            shape(c, shadow, 'M-3 -2 L3 -2 L2.3 12 L-2 12Z')
            line(c, rim, 'M-2.6 5 L-2 11')
        }),
        shin: part(13, 17, 5, 4, (c) => {
            shape(c, ink, 'M-2 -2 L2 -2 L2 8 L6 10 L6 12 L-2.5 12Z')
            line(c, '#87919e', 'M-2 1 L-2 10 M2 8 L5 10')
            line(c, wool, 'M-2 1 L2 1')
        }),
    }
    const out = variant ? drawLook(variant, standard, skin, ink, density) : standard
    if (darken > 0) for (const art of Object.values(out)) dim(art, darken)
    return out
}

function dim({ canvas }: Art, amount: number) {
    const ctx = canvas.getContext('2d') as Ctx
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.fillStyle = rgba(ink, amount)
    ctx.fillRect(0, 0, canvas.width, canvas.height)
}

function shape(c: Ctx, fill: string | CanvasGradient, path: string, width = 1) {
    const p = new Path2D(path)
    c.fillStyle = fill
    c.fill(p)
    if (width) {
        c.strokeStyle = ink
        c.lineWidth = width
        c.stroke(p)
    }
}
function line(c: Ctx, color: string, path: string) {
    c.strokeStyle = color
    c.lineWidth = 0.85
    c.stroke(new Path2D(path))
}

function hueColor(hue: number) {
    const channel = (offset: number) => {
        const k = (offset + hue / 60) % 6
        return Math.round(245 - 204 * Math.max(0, Math.min(k, 4 - k, 1))).toString(16)
    }
    return '#' + channel(5) + channel(3) + channel(1)
}
