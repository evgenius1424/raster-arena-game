import { hashString } from '../../core/random'
import { createArt, hGradient, shade, vGradient } from '../canvas'
import type { Art, CharacterArt, CharacterSizes } from '../types'
import { dim, drawLook, inkPen } from '../looks'
import { FOUNDRY_LOOKS } from './looks'
import { C } from './palette'

export const FOUNDRY_SIZES: CharacterSizes = {
    thigh: 11,
    shin: 11,
    torso: 13.5,
    upperArm: 7.5,
    foreArm: 7,
    neck: 1.5,
    hipY: 2,
    hipSpread: 1.6,
    shoulderSpread: 2.2,
    stride: 9,
    stepLift: 7.5,
    ankleHeight: 1.8,
}

const SKINS: Record<string, string> = {
    b: '#3d8bff',
    r: '#ff4d5e',
    white: '#e8eef8',
    dk: '#9a7cff',
    bn: '#ffa53d',
    nuker: '#4dffa0',
}

export function foundrySkinColor(skinId: string): string {
    return SKINS[skinId] ?? `hsl(${hashString(skinId) % 360} 80% 62%)`
}

export function foundryCharacter(
    skin: string,
    look: number,
    darken: number,
    density: number,
): CharacterArt {
    const color = skin.startsWith('#') ? skin : '#8899aa'
    const limbs = {
        upperArm: part(10, 13, 5, 3, density, color, shoulder),
        foreArm: part(9, 12, 4.5, 2, density, color, gauntlet),
        thigh: part(10, 16, 5, 2.4, density, color, thigh),
        shin: part(10, 14, 5, 3, density, color, shin),
    }
    const out = drawLook(FOUNDRY_LOOKS[look] ?? FOUNDRY_LOOKS[0], limbs, color, C.ink, density)
    out.boot = part(12, 7, 4, 3, density, color, boot)
    // Cool reflected light still reaches the far limbs. Keep the two legs distinct.
    if (darken > 0) for (const art of Object.values(out)) dim(art, '#102345', darken * 0.72)
    return out
}

type Ctx = CanvasRenderingContext2D
const { shape, line } = inkPen(C.ink)
const JOINT = '#19263e'
const EDGE = '#eaffff'

function part(
    w: number,
    h: number,
    x: number,
    y: number,
    density: number,
    skin: string,
    paint: (ctx: Ctx, skin: string) => void,
): Art {
    const { ctx, canvas } = createArt(w, h, density)
    ctx.translate(x, y)
    paint(ctx, skin)
    return { canvas, density, pivot: { x, y } }
}

function enamel(ctx: Ctx, skin: string, r: number) {
    return hGradient(ctx, -r, r, [
        [0, shade(skin, -0.28)],
        [0.18, shade(skin, 0.48)],
        [0.38, skin],
        [0.76, skin],
        [1, shade(skin, -0.42)],
    ])
}

function shoulder(ctx: Ctx, skin: string) {
    shape(ctx, JOINT, 'M-2 1H2L2.3 6.4Q2.2 9 -1 8L-2 6Z', 0.75)
    shape(
        ctx,
        vGradient(ctx, -2.5, 4, [
            [0, EDGE],
            [0.24, shade(skin, 0.35)],
            [0.42, skin],
            [0.76, skin],
            [1, shade(skin, -0.5)],
        ]),
        'M-3.6 2.8L-3.2 -.8Q-2.7 -2.5 .5 -2.4L3 -.9L3.8 2.5L1.7 4.1H-2Z',
        0.85,
    )
    line(ctx, EDGE, 'M-2.9 1L-2.4 -.8L-.5 -1.6', 0.72)
    line(ctx, shade(skin, 0.62), 'M-1.6 3.2H1.5L2.8 2.1', 0.58)
    line(ctx, '#85aac4', 'M-1.6 5.2L1.2 5.6', 0.8)
}

function gauntlet(ctx: Ctx, skin: string) {
    shape(ctx, JOINT, 'M-2 4H2L2.4 7.6L.7 9H-1.4L-2.4 7Z', 0.7)
    shape(ctx, enamel(ctx, skin, 2.6), 'M-2.6 -.4L-.8 -1.2L2.3 -.3L1.8 5H-1.8Z', 0.78)
    line(ctx, EDGE, 'M-1.9 0L-1.5 3.3', 0.66)
    line(ctx, '#b3cde4', 'M-1.8 5.6H1.7M-1.3 7L-.2 7.6', 0.8)
}

function thigh(ctx: Ctx, skin: string) {
    shape(
        ctx,
        hGradient(ctx, -3.3, 3.3, [
            [0, '#91b5cd'],
            [0.25, '#415272'],
            [0.7, JOINT],
            [1, '#0e1221'],
        ]),
        'M-3.3 -.7L-.6 -1.7L3.2 -.6L3.3 3L2.2 10.8L-1.8 11.6L-3.2 5Z',
        0.84,
    )
    shape(ctx, enamel(ctx, skin, 3), 'M-2.3 1L1.8 .2L3.4 1.8L2.7 7L.2 8.6L-1.7 6.6Z', 0.7)
    line(ctx, EDGE, 'M-1.8 1.6L1.4 .9L2.4 1.9', 0.7)
    line(ctx, shade(skin, -0.53), 'M-1.4 5L.1 6.1L2.6 4.5', 0.7)
    line(ctx, '#82a8c6', 'M-1.6 8.8L.1 9.7L2.1 8.8', 0.8)
}

function shin(ctx: Ctx, skin: string) {
    shape(ctx, JOINT, 'M-2.8 0H2.7L2.1 10H-2.2Z', 0.8)
    shape(ctx, enamel(ctx, skin, 2.7), 'M-2.7 -.9L0 -2.2L3.1 -.9L2.8 2L.6 3.2L-2.1 2Z', 0.78)
    line(ctx, EDGE, 'M-1.9 -.8L.1 -1.5L2.3 -.6', 0.74)
    shape(
        ctx,
        hGradient(ctx, -2.5, 2.5, [
            [0, '#567494'],
            [0.45, '#9cc1db'],
            [0.6, EDGE],
            [1, '#83adc8'],
        ]),
        'M-2 2L.4 3L2.8 2L2.1 7L.6 8L-1.3 6.6Z',
        0.55,
    )
    line(ctx, JOINT, 'M-.4 3.1L-.1 6.2', 0.6)
}

function boot(ctx: Ctx, skin: string) {
    shape(ctx, JOINT, 'M-2.5 -1.9L2.3 -1.6L3.4 -.2L6.3 .8L6.7 2.6H-2.9Z', 0.84)
    line(ctx, '#a5c5dc', 'M-2 -1.2L1 -.9L3 .5L5 .9', 0.85)
    line(ctx, skin, 'M-2 1.2H.3', 1)
}
