import { createArt, disc, shade, vGradient } from '../canvas'
import type { WeaponArt } from '../types'
import { crystal, flame, gem, gold, line, wood, type Ctx } from './draw'
import { W } from './palette'

interface Staff {
    width: number
    height: number
    sockets: Omit<WeaponArt, 'canvas' | 'density'>
    draw(ctx: Ctx, d: number): void
}

const GLOW = 4

export const arsenal: Staff[] = [
    held(28, 12, 6, 5, 11, null, moonblade),
    held(28, 10, 5, 4, 20, null, wand),
    held(38, 20, 10, 14, 21, 22, shardStaff),
    held(34, 20, 10, 12, 19, 17, flaskStaff),
    held(41, 22, 11, 12, 24, 20, fireStaff),
    held(42, 20, 10, 10, 28, 20, stormStaff),
    held(32, 24, 10, 8, 21, 18, grimoire, 17.8),
    held(38, 24, 12, 11, 21, 16.6, sunStaff),
    held(41, 22, 11.6, 13, 25, 21, curseStaff),
]

const cache = new Map<string, WeaponArt>()

export function wizardWeapon(id: number, density: number): WeaponArt {
    const key = `${id}:${density}`
    const hit = cache.get(key)
    if (hit) return hit
    const { width, height, sockets, draw } = (arsenal[id] ?? arsenal[1])!
    const { canvas, ctx } = createArt(width, height, density)
    ctx.translate(GLOW, GLOW)
    draw(ctx, density)
    const art = { canvas, density, ...sockets }
    cache.set(key, art)
    return art
}

function held(
    w: number,
    h: number,
    muzzleY: number,
    rear: number,
    barrel: number,
    front: number | null,
    draw: Staff['draw'],
    gripY = muzzleY,
): Staff {
    const at = (x: number, y: number) => ({ x: x + GLOW, y: y + GLOW })
    const rearGrip = at(rear, gripY)
    return {
        width: w + GLOW * 2,
        height: h + GLOW * 2,
        draw,
        sockets: {
            pivot: rearGrip,
            rearGrip,
            frontGrip: front === null ? null : at(front, gripY),
            muzzle: at(rear + barrel, muzzleY),
            reach: w + GLOW - rear - barrel,
        },
    }
}

function moonblade(ctx: Ctx, d: number) {
    glow(ctx, d, '#9fdcff', 3, () =>
        part(
            ctx,
            vGradient(ctx, 2, 9, [
                [0, '#ffffff'],
                [0.5, '#c4e6ff'],
                [1, '#6f9cd0'],
            ]),
            'M9 4.4Q17 1.4 27 5.4Q18 9.4 9 7.6Z',
        ),
    )
    line(ctx, '#5f8fc4', 'M10 6Q17 4.6 23.6 5.6', 0.6)
    part(ctx, wood(ctx, 4.4, 3.2, W.leather), 'M1.6 4.6H8V7.4H1.6Z')
    line(ctx, W.goldHi, 'M3.4 4.6L2.6 7.4M5.4 4.6L4.6 7.4M7.4 4.6L6.6 7.4', 0.6)
    part(ctx, gold(ctx, 1, 10), 'M8 5Q7 2.4 10.2 1Q9.4 3.4 10.4 5V7Q9.4 8.6 10.2 11Q7 9.6 8 7Z')
    gem(ctx, d, 1.8, 6, 1.5, W.emerald, '#e2fff6', 2)
}

function wand(ctx: Ctx, d: number) {
    ctx.translate(0, -2)
    part(
        ctx,
        wood(ctx, 5, 4, W.woodHi),
        'M1 5.4Q5 4 8 5.6Q14 5 20.4 6.2V7.8Q14 8.8 8 8.6Q5 10 1 8.8Z',
    )
    line(ctx, W.woodDark, 'M8 7Q12 5.6 14 7.4T19.6 7', 0.7)
    part(ctx, gold(ctx, 4.6, 5), 'M6.4 4.8H8.6V9.4H6.4ZM18.4 5.2H20.4V8.8H18.4Z', 0.5)
    glow(ctx, d, W.gold, 4, () => part(ctx, W.goldHi, star(22.6, 7, 4.8), 0.5))
    disc(ctx, '#ffffff', 22.6, 7, 1.1)
}

function shardStaff(ctx: Ctx, d: number) {
    staff(ctx, 10, 26, '#5f5a78')
    part(
        ctx,
        vGradient(ctx, 4, 16, [
            [0, W.silverHi],
            [1, W.silverDark],
        ]),
        'M24 10Q24 5 29 3.6Q27 7 28.6 10Q27 13 29 16.4Q24 15 24 10Z',
        0.7,
    )
    crystal(ctx, d, 26, 6.4, 8, 2, W.frost, W.frostHot)
    crystal(ctx, d, 26, 13.6, 8, 2, W.frost, W.frostHot)
    crystal(ctx, d, 26, 10, 11, 3.4, W.frost, W.frostHot)
}

function flaskStaff(ctx: Ctx, d: number) {
    staff(ctx, 10, 20, W.wood)
    glow(ctx, d, W.venom, 4, () => {
        ctx.fillStyle = vGradient(ctx, 4, 16, [
            [0, '#f4fff2'],
            [0.36, W.venom],
            [1, '#1f8a4c'],
        ])
        ctx.beginPath()
        ctx.arc(26, 10, 5.8, 0, Math.PI * 2)
        ctx.fill()
    })
    line(ctx, W.ink, 'M31.8 10A5.8 5.8 0 1 1 20.2 10A5.8 5.8 0 1 1 31.8 10Z', 0.8)
    for (const [x, y, r] of [
        [24.6, 12, 1],
        [28, 10.4, 0.8],
        [26, 8, 0.6],
    ] as const)
        disc(ctx, '#eafff0cc', x, y, r)
    line(ctx, '#ffffffcc', 'M22.4 8.4Q23.4 5.8 26 5.6', 1.1)
    part(ctx, wood(ctx, 8, 4, W.woodHi), 'M31 8.2H33V11.8H31Z', 0.6)
    for (const [color, width] of [
        [W.ink, 2],
        [W.gold, 1.1],
    ] as const)
        line(
            ctx,
            color,
            'M19 10Q19.6 3 27 3.2Q30 3.4 31 5.4M19 10Q19.6 17 27 16.8Q30 16.6 31 14.6',
            width,
        )
    collar(ctx, 18, 10, 5)
}

function fireStaff(ctx: Ctx, d: number) {
    staff(ctx, 11, 26, '#6b3428')
    ctx.save()
    ctx.translate(33.6, 11)
    ctx.rotate(Math.PI / 2)
    flame(ctx, d, 0, 0, 7.4)
    ctx.restore()
    gem(ctx, d, 32.4, 11, 4, W.fire, W.fireHot, 6)
    for (const flip of [1, -1]) {
        ctx.save()
        ctx.translate(0, 11)
        ctx.scale(1, flip)
        part(
            ctx,
            gold(ctx, -8, 9),
            'M24.4 0V-3Q26 -8.4 32.4 -8.6Q36.4 -8.2 37.4 -4.6Q34.4 -6.6 31.4 -5.6Q28.4 -4 28.6 0Z',
            0.7,
        )
        line(ctx, W.goldHi, 'M26 -3Q27.6 -7 32 -7.4', 0.6)
        ctx.restore()
    }
    collar(ctx, 23, 11, 6)
}

function stormStaff(ctx: Ctx, d: number) {
    staff(ctx, 10, 27, '#4d4a86')
    const prongs =
        'M27 10Q27.4 3.4 33 2.6Q37 2.4 41 4.4Q35.4 4.4 32.6 7Q31 8.6 31 10Q31 11.4 32.6 13Q35.4 15.6 41 15.6Q37 17.6 33 17.4Q27.4 16.6 27 10Z'
    part(
        ctx,
        vGradient(ctx, 2, 18, [
            [0, W.silverHi],
            [0.5, W.silver],
            [1, W.silverDark],
        ]),
        prongs,
    )
    glow(ctx, d, '#7ab8ff', 4, () =>
        line(ctx, '#eaf8ff', 'M31 10L34 7.6L35 11.4L37.4 8.4L38.4 11L41 9.6', 1),
    )
    gem(ctx, d, 29.6, 10, 2.5, '#6aa8ff', '#e8f6ff', 5)
    collar(ctx, 25, 10, 5.4)
}

function grimoire(ctx: Ctx, d: number) {
    part(
        ctx,
        vGradient(ctx, 8, 20, [
            [0, '#7a48b8'],
            [1, '#331a5c'],
        ]),
        'M1 10.4L13 13.4L25 10.4V17.4L13 20.6L1 17.4Z',
    )
    part(
        ctx,
        '#f6ecd2',
        'M2 8Q8.6 7.4 13 11.4Q17.4 7.4 24 8V14.6Q17.4 14.4 13 18Q8.6 14.4 2 14.6Z',
        0.7,
    )
    line(
        ctx,
        '#a08c68',
        'M4 10Q8 9.8 11.4 12.6M4 12.2Q8 12 11.4 14.8M22 10Q18 9.8 14.6 12.6M22 12.2Q18 12 14.6 14.8M13 11.6V17.6',
        0.6,
    )
    line(ctx, W.gold, 'M1.6 17L13 20L24.4 17', 0.9)
    for (const [x, y, r] of [
        [9, 4.6, 1.8],
        [18, 4, 2.3],
        [27.4, 9.6, 3.4],
    ] as const)
        gem(ctx, d, x, y, r, W.arcane, W.arcaneHot, 5)
}

function sunStaff(ctx: Ctx, d: number) {
    staff(ctx, 12, 22, '#e9dfc8')
    glow(ctx, d, W.gold, 6, () => {
        let rays = ''
        for (let i = 0; i < 24; i++) {
            const angle = (i / 24) * Math.PI * 2
            const reach = i % 2 ? 5.6 : i % 4 ? 7.6 : 9.4
            rays += `${i ? 'L' : 'M'}${28 + Math.cos(angle) * reach} ${12 + Math.sin(angle) * reach}`
        }
        part(ctx, gold(ctx, 3, 18), `${rays}Z`, 0.7)
    })
    gem(ctx, d, 28, 12, 4.6, '#ffd257', '#fffbe0', 4)
    line(
        ctx,
        '#b8822e',
        'M25.8 11.4Q26.6 10.4 27.4 11.4M29 11.4Q29.8 10.4 30.6 11.4M26.2 13.4Q28.2 15 30.2 13.4',
        0.6,
    )
    collar(ctx, 18, 12, 5)
}

function curseStaff(ctx: Ctx, d: number) {
    part(
        ctx,
        wood(ctx, 9, 5, '#4c3b46'),
        'M1 10Q8 8.6 14 11Q20 9 27 10.4V13.2Q20 12.4 14 13.8Q8 11.6 1 13Z',
    )
    for (const [x, y, dir] of [
        [8, 9.8, -1],
        [13, 13, 1],
        [19, 10, -1],
        [23, 12.8, 1],
    ] as const)
        part(ctx, '#6d5862', `M${x} ${y}L${x + 1} ${y + dir * 3.4}L${x + 2.6} ${y}Z`, 0.5)
    glow(ctx, d, W.curse, 6, () =>
        part(
            ctx,
            vGradient(ctx, 3, 19, [
                [0, '#fbfaf0'],
                [0.6, '#d5d6c4'],
                [1, '#8b9484'],
            ]),
            'M24.4 11Q23.6 3.4 30.4 3.6Q35 4 36 8Q39.4 9 40.6 13Q37 11.6 34.4 13.6Q33 17 28.6 16.6Q24.6 16 24.4 11Z',
        ),
    )
    line(ctx, '#7d8478', 'M34.4 11.8Q37.4 10.8 40 12.6M27 14.6Q30 15.4 33 13.6', 0.6)
    disc(ctx, W.ink, 31, 8.6, 2.5)
    glow(ctx, d, W.curse, 4, () => disc(ctx, W.curse, 31.2, 8.6, 1.4))
    for (const path of ['M25 5Q21 3 19.4 .8Q24 1 27 3.8Z', 'M24.4 8Q19.4 7.6 17 5.4Q22 4.8 25 6Z'])
        part(ctx, '#2c2a3e', path, 0.6)
}

function staff(ctx: Ctx, y: number, length: number, base: string) {
    part(
        ctx,
        wood(ctx, y - 1.9, 3.8, base),
        `M1 ${y - 1}Q1 ${y - 1.9} 2 ${y - 1.9}H${length}V${y + 1.9}H2Q1 ${y + 1.9} 1 ${y + 1}Z`,
    )
    line(ctx, shade(base, 0.45), `M4 ${y - 0.8}h5M12 ${y - 0.4}h6`, 0.5)
    part(ctx, gold(ctx, y - 2.4, 4.8), `M.6 ${y - 2.2}H3V${y + 2.2}H.6Z`, 0.6)
    collar(ctx, 9.4, y, 4.4)
}

function collar(ctx: Ctx, x: number, y: number, tall: number) {
    part(ctx, gold(ctx, y - tall / 2, tall), `M${x} ${y - tall / 2}h1.8v${tall}h-1.8Z`, 0.5)
}

function part(ctx: Ctx, paint: string | CanvasGradient, path: string, width = 0.9) {
    ctx.fillStyle = paint
    ctx.fill(new Path2D(path))
    line(ctx, W.ink, path, width)
}

function glow(ctx: Ctx, d: number, color: string, blur: number, draw: () => void) {
    ctx.save()
    ctx.shadowColor = color
    ctx.shadowBlur = blur * d
    draw()
    ctx.restore()
}

function star(x: number, y: number, r: number) {
    let path = ''
    for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4
        const reach = i % 2 ? r * 0.36 : r
        path += `${i ? 'L' : 'M'}${x + Math.cos(angle) * reach} ${y + Math.sin(angle) * reach}`
    }
    return `${path}Z`
}
