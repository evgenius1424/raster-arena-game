import { hashString, hex, mix, PixelBuffer, type Rgba } from '@game/sprites'
import type { CharacterArt, CharacterSizes, PartArt } from '../types'
import { P } from './palette'

export const FOUNDRY_SIZES: CharacterSizes = {
    thigh: 10,
    shin: 10,
    torso: 14,
    upperArm: 7,
    foreArm: 7,
    neck: 2,
    hipY: 3,
    crouchHipY: 13,
}

const SKINS: Record<string, string> = {
    b: '#3d8bff',
    r: '#ff4d5e',
    white: '#e8eef8',
    dk: '#8a6cff',
    bn: '#ffa53d',
    nuker: '#4dffa0',
}

const SUIT = hex('#323a4c')
const SUIT_HI = hex('#4a5469')
const PLATE = hex('#5d6b84')
const PLATE_HI = hex('#a5b4cc')
const PLATE_LO = hex('#3e485c')
const BOOT = hex('#151922')
const GLOVE = hex('#262c38')
const VISOR = P.cyan
const VISOR_HI = P.cyanHot

export function foundrySkinColor(skinId: string): Rgba {
    const known = SKINS[skinId]
    if (known) return hex(known)
    const h = hashString(skinId) % 360
    return hslHex(h)
}

export function foundryCharacter(skin: Rgba): CharacterArt {
    const skinLo = mix(skin, P.ink, 0.45)
    return {
        head: head(skin, skinLo),
        torso: torso(skin, skinLo),
        upperArm: upperArm(skin, skinLo),
        foreArm: foreArm(),
        thigh: thigh(),
        shin: shin(),
    }
}

function head(skin: Rgba, skinLo: Rgba): PartArt {
    const b = new PixelBuffer(11, 11)
    b.rect(2, 2, 7, 8, PLATE)
    b.rect(3, 1, 5, 1, PLATE)
    b.hline(3, 7, 2, PLATE_HI)
    b.vline(2, 3, 8, PLATE_HI)
    b.rect(3, 1, 3, 2, skin)
    b.hline(3, 5, 1, mix(skin, P.amberHot, 0.3))
    b.rect(6, 4, 3, 3, VISOR)
    b.hline(7, 8, 4, VISOR_HI)
    b.rect(2, 8, 7, 2, PLATE_LO)
    b.set(3, 6, skinLo)
    b.outline(P.ink)
    return { buffer: b, pivot: { x: 5, y: 10 } }
}

function torso(skin: Rgba, skinLo: Rgba): PartArt {
    const b = new PixelBuffer(12, 17)
    b.rect(2, 1, 8, 15, SUIT)
    b.rect(3, 2, 7, 8, PLATE)
    b.hline(3, 9, 2, PLATE_HI)
    b.vline(3, 3, 9, PLATE_HI)
    b.rect(3, 10, 7, 1, PLATE_LO)
    b.line(4, 9, 8, 5, skin)
    b.line(5, 9, 9, 5, skinLo)
    b.rect(2, 12, 8, 2, BOOT)
    b.set(6, 12, P.amber)
    b.rect(2, 14, 8, 2, SUIT_HI)
    b.outline(P.ink)
    return { buffer: b, pivot: { x: 6, y: 15 } }
}

function upperArm(skin: Rgba, skinLo: Rgba): PartArt {
    const b = new PixelBuffer(8, 10)
    b.rect(2, 2, 4, 7, SUIT)
    b.rect(1, 1, 6, 4, skin)
    b.hline(2, 5, 1, mix(skin, P.amberHot, 0.35))
    b.hline(1, 6, 4, skinLo)
    b.outline(P.ink)
    return { buffer: b, pivot: { x: 4, y: 2 } }
}

function foreArm(): PartArt {
    const b = new PixelBuffer(6, 10)
    b.rect(2, 1, 3, 6, SUIT_HI)
    b.rect(1, 6, 4, 3, GLOVE)
    b.set(2, 6, PLATE)
    b.outline(P.ink)
    return { buffer: b, pivot: { x: 3, y: 1 } }
}

function thigh(): PartArt {
    const b = new PixelBuffer(8, 13)
    b.rect(2, 1, 5, 11, SUIT)
    b.rect(4, 2, 3, 7, PLATE)
    b.vline(4, 2, 8, PLATE_HI)
    b.outline(P.ink)
    return { buffer: b, pivot: { x: 4, y: 2 } }
}

function shin(): PartArt {
    const b = new PixelBuffer(11, 13)
    b.rect(2, 1, 5, 8, SUIT)
    b.rect(2, 1, 5, 3, PLATE)
    b.hline(3, 6, 1, PLATE_HI)
    b.rect(5, 4, 2, 5, PLATE_LO)
    b.rect(1, 8, 6, 3, BOOT)
    b.rect(7, 9, 2, 2, BOOT)
    b.hline(2, 8, 8, PLATE_LO)
    b.outline(P.ink)
    return { buffer: b, pivot: { x: 4, y: 2 } }
}

function hslHex(h: number): Rgba {
    const f = (n: number) => {
        const k = (n + h / 30) % 12
        const c = 0.75 * Math.min(0.6, 1 - 0.6) * 2
        return Math.round(255 * (0.6 - (c / 2) * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
    }
    const toHex = (v: number) => v.toString(16).padStart(2, '0')
    return hex(`#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`)
}
