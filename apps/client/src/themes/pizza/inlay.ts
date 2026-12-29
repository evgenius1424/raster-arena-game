import type { Rng } from '../../core/random'
import { disc, fill, rect, shade, vGradient } from '../canvas'
import { basil, line, pepperoni, type Ctx } from './draw'

export function stamp(c: Ctx, x: number, y: number) {
    c.save()
    c.translate(x, y)
    c.rotate(-0.16)
    const ear =
        'M-11 0Q-5 -3 10 0M-6 -1Q-10 -1 -11 -4Q-7 -4 -6 -1M-5 -1Q-9 0 -9 3Q-6 3 -5 -1M8 0L12 -1'
    for (const ink of ['#ffb96c8c', '#75372e']) {
        line(c, ink, ear, 0.85)
        for (let i = 0; i < 3; i++) {
            fill(c, ink, `M${i * 4 - 2} -1q-3 0 -4 -4q3 0 4 4m.3 .8q-3 0 -4 4q3 0 4 -4`)
        }
        c.translate(0, -0.8)
    }
    c.restore()
}

export function lemons(c: Ctx, x: number) {
    c.save()
    c.translate(x, 3)
    rect(c, '#5b332e', 0, 0, 32, 13)
    rect(c, '#295566', 0, 0, 32, 12)
    fill(c, '#d8b073', 'M1 1L11 1.5L16 0L21 1H31V11H19L15 12L9 10.5H1Z')
    for (let i = 0; i < 2; i++) {
        c.save()
        c.translate(i ? 32 : 0, 0)
        if (i) c.scale(-1, 1)
        fill(
            c,
            '#255461',
            'M0 1Q7 2 4 6Q3 8 2 5Q4 6 3 4L0 3ZM0 11Q7 10 9 7Q5 12 0 12ZM13 0L16 4L19 0Z',
        )
        fill(c, '#357361', 'M5 6Q5 -1 11 3Q7 3 5 6M10 3Q13 1 15 6Q11 6 10 3')
        fill(c, '#b76726', 'M7 9Q6 5 10 4Q15 3 13 8L10 10Z')
        fill(c, '#ffb52e', 'M7 8Q7 5 10 4Q15 3 12 7L10 9Z')
        disc(c, '#ffe7a2', 9, 5.7, 1)
        c.restore()
    }
    fill(c, '#277071', 'M13 11L16 7L19 11Z')
    line(c, '#ffecb6a8', 'M1 1H14M19 1H30', 0.8)
    c.restore()
}

export function alTaglio(c: Ctx, x: number, w: number, rng: Rng) {
    c.save()
    c.translate(x, 0)
    const dough = `M0 1H${w}L${w - 1} 11Q${w - 2} 15 ${w - 8} 14L${w * 0.62} 15L6 14Q0 14 0 10Z`
    c.fillStyle = vGradient(c, 0, 15, [
        [0, '#ffcd79'],
        [0.21, '#c96929'],
        [0.8, '#ce7632'],
        [1, '#76392c'],
    ])
    c.fill(new Path2D(dough))
    const sauce = `M2 5Q4 2 12 3L${w * 0.65} 2L${w - 4} 3Q${w + 1} 9 ${w - 5} 12L${w * 0.4} 13L4 12Z`
    fill(c, '#972e1c', sauce)
    c.clip(new Path2D(sauce))
    fill(c, '#cc4420', `M1 2H${w}V10L${w * 0.54} 12L2 10Z`)
    for (let u = 1; u < w; u += 14 + rng() * 11) {
        c.save()
        c.translate(u, 3 + rng() * 3)
        c.scale(0.65 + rng() * 0.62, 0.68 + rng() * 0.49)
        c.rotate((rng() - 0.5) * 0.37)
        const curd = 'M0 3C0 -2 6 2 11 1S21 7 15 7Q12 6 7 8Q1 9 0 3Z'
        fill(c, '#9b391c', curd)
        c.translate(0, -1)
        fill(c, '#f1b859', curd)
        fill(c, '#ffe09a', 'M1 3Q3 1 11 2Q17 1 17 5Q10 4 7 7Q2 8 1 3Z')
        disc(c, '#c7792e', 7, 4, 1.1)
        line(c, '#fff5cd', 'M9 3L12 2.5', 0.9)
        c.restore()
    }
    for (let i = 0; i < w * 0.28; i++)
        disc(c, i % 3 ? '#8b271b8c' : '#ffdc7799', rng() * w, 3 + rng() * 9, 0.25 + rng() * 0.77)
    const a = 9 + rng() * (w - 20)
    if (w > 41) pepperoni(c, a < w / 2 ? w - 7 : 8, 7.2, 4.7, 0.32)
    basil(c, a, 8, 5.5, -0.4)
    basil(c, a - 4, 6, 3.8, 0.72)
    c.restore()
}

// Worn enamel on the face, below the unbroken lip of the platform.
export function tricolore(c: Ctx, x: number) {
    c.save()
    c.translate(x, 3)
    fill(c, '#723425', 'M0 0H32V11L30 13H1Z')
    for (const [i, tone] of ['#187050', '#fff0d2', '#c63727'].entries()) {
        c.fillStyle = vGradient(c, 0, 12, [
            [0, shade(tone, 0.18)],
            [0.38, tone],
            [1, shade(tone, -0.28)],
        ])
        c.fillRect(1 + i * 10, 0.55, 10, 10.6)
    }
    line(c, '#ffecb286', 'M2 1.5H22M26 1.5H29', 0.7)
    fill(c, '#924b34', 'M0 5L3 10L7 12H0ZM21 0L23 2L27 0ZM24 12L27 10L30 11L32 6V12Z')
    line(c, '#81433275', 'M8 9L12 8M18 5L25 4M6 4L9 4', 0.55)
    c.restore()
}
