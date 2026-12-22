import type { WeaponArt } from '../types'
import { illustration, type Pen, ink, steel, wood, brass, rim } from './draw'

const cache = new Map<string, WeaponArt>()
export function noirWeapon(id: number, density: number): WeaponArt {
    const key = id + ':' + density
    const hit = cache.get(key)
    if (hit) return hit
    const spec = arsenal[id] ?? arsenal[1]
    const pen = illustration(spec.width, 20, density)
    spec.draw(pen)
    const art = { canvas: pen.canvas, density, ...spec.sockets }
    cache.set(key, art)
    return art
}

export const arsenal = [
    design(5, 11, null, ({ line }) => {
        line('M3 10H15Q16 10 16 12Q16 15 13 14', ink, 3)
        line('M11 10H15Q16 10 16 12Q16 15 13 14', brass, 1.7)
        line('M2 8.6H15', rim, 0.7)
        line('M3 9V11', brass)
    }),
    design(10, 20, 22, ({ shape, line, disc }) => {
        shape('M1 10L11 8V12L1 15Z M9 10L13 11L10 17H7Z M21 10H24L23 16H20Z', wood)
        shape('M7 7H23V9H30V11H23V12H7Z', steel)
        line('M7 7H23M24 9H30', rim, 0.7)
        line('M26 9V11M28 9V11M29 9V7', ink)
        line('M11 9H15', '#ffcb71')
        disc(17, 14, 4.6, ink)
        disc(17, 14, 3, steel)
        disc(17, 14, 1, brass)
    }),
    design(9, 21, 21, ({ shape, line }) => {
        shape('M2 16L7 9H26V14H11L6 18Z', wood)
        shape('M8 7H30V12H8Z', steel)
        line('M8 7H30', rim, 0.8)
        line('M15 9.5H30M13 8V12M28 7V12', ink)
        line('M15 13H24M10 9H11', '#ffa15b')
    }),
    design(10, 19, 21, ({ shape, line, disc }) => {
        shape('M2 10H24V14H13L10 17H7L8 13H2Z', wood)
        shape('M10 7L15 5H29V14H15L10 12Z', steel)
        line('M11 7L15 5H29', rim, 0.8)
        line('M15 6V13M26 5V14', ink, 2)
        shape('M18 8H22L23 9H25V11H23L22 12H18Z', '#96351d')
        line('M19 9H22', '#ffce63')
        disc(12, 10, 1, brass)
    }),
    design(11, 24, 24, ({ shape, line }) => {
        shape('M9 10H27V15H22V13H14L12 18H9Z', wood)
        shape('M1 4L6 6H21L23 7L26 6H35V13H6L1 15Z', steel)
        line('M1 4L6 6H21L23 7M26 6H35', rim, 0.8)
        line('M2 12H35M6 7V13M31 6V13', ink, 1.6)
        line('M28 7V11', '#ff7928', 2)
        line('M15 8L18 7M23 9L25 8', '#909292', 0.7)
    }),
    design(13, 28, 26, ({ shape, line }) => {
        shape('M1 9L10 8L14 10H31L29 13H16L13 16H10L11 12L1 16Z', wood)
        shape('M11 8H30V9H41V11H11Z', steel)
        line('M12 8H30M31 9H41', rim, 0.65)
        line('M16 5V8M23 5V8M39 8V11', ink, 2)
        shape('M12 3H16V4H23L27 2V7L23 6H16V7H12Z', ink)
        line('M13 3H16M17 4H23', rim, 0.6)
        line('M27 3V6', '#ffe39b')
    }),
    design(6, 21, null, ({ shape, line, disc }) => {
        shape('M3 8H11V17H4Z', wood)
        shape('M2 5H15V7H20V13H2Z', ink)
        line('M2 5H15M3 12H14', rim, 0.7)
        disc(9, 9, 3, steel)
        disc(9, 9, 1, brass)
        shape('M26 2Q10 10 26 18Z', '#a0adb9')
        line('M25 2Q11 10 25 18', rim, 0.75)
        disc(24, 10, 3, '#bdeaff', '#254a69')
        line('M24 8V10', rim)
    }),
    design(8, 21, 18, ({ line, shape }) => {
        line('M3 10H28', ink, 4)
        line('M2 8H24', rim, 0.7)
        shape('M4 8H11V13H4Z M15 8H21V13H15Z', wood)
        line('M5 10Q1 19 14 17T24 8', ink, 1.6)
        line('M23 7V13M26 7V13', brass, 1.6)
        line('M24 3L29 6L26 8L29 10', '#ae72ff', 1.5)
    }),
    design(11, 25, 26, ({ shape, line, disc }) => {
        shape('M4 6H31L36 8V12L31 15H15L12 18H8L9 14H4Z', steel)
        line('M10 6V3H23V6', ink, 2)
        line('M4 6H31L36 8M10 2H23', rim, 0.75)
        line('M5 13H31M24 7V13M27 7V13M30 7V13M34 7V13', ink, 1.6)
        disc(16, 11, 6, ink)
        disc(16, 11, 4, brass)
        disc(16, 11, 2, steel)
        line('M32 8V12', '#56ea95', 2)
    }),
] as const

function design(rear: number, length: number, front: number | null, draw: (pen: Pen) => void) {
    const rearGrip = { x: rear, y: front === null ? 10 : 12 }
    const muzzle = { x: rear + length, y: 10 }
    return {
        width: muzzle.x + 1,
        draw,
        sockets: {
            pivot: rearGrip,
            rearGrip,
            frontGrip: front ? { x: front, y: 12 } : null,
            muzzle,
        },
    }
}
