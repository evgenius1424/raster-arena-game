import { createArt, rgba, shade, vGradient } from '../canvas'
import { cloth, outlined } from '../wizard/draw'
import { wizardCharacter, WIZARD_SIZES } from '../wizard/character'
import type { Art, CharacterArt } from '../types'

export const NOIR_SIZES = { ...WIZARD_SIZES }
let COAT = '#2b2f38'
function mix(a: string, b: string, k: number) { const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) * (1 - k) + p(b, i) * k).toString(16).padStart(2, '0')).join('') }

export function noirCharacter(skin: string, darken: number, d: number): CharacterArt {
    COAT = mix('#23272f', skin, 0.34)
    const base = wizardCharacter(COAT, 0, d)
    const out = { ...base, head: head(skin, d), torso: torso(skin, d), upperArm: limb(d, 11, 12, 5.5, 2.2, 5.2, 9.6), foreArm: fore(skin, d), thigh: thigh(d), shin: shin(d) }
    if (darken) for (const a of Object.values(out)) {
        const ctx = a.canvas.getContext('2d')!; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = rgba('#05070a', darken); ctx.fillRect(0, 0, 999, 999); ctx.restore()
    }
    return out
}
function head(skin: string, d: number): Art {
    const { canvas, ctx } = createArt(24, 22, d); ctx.translate(11, 19)
    outlined(ctx, () => { ctx.moveTo(-3.6, -1); ctx.lineTo(-3.8, -8); ctx.lineTo(4, -8); ctx.lineTo(5, -4.4); ctx.lineTo(4, -3.4); ctx.lineTo(3.4, 0); ctx.closePath() }, '#c9a78c')
    ctx.fillStyle = 'rgba(10,12,16,.7)'; ctx.fillRect(-3.6, -8, 8.2, 3.2)
    outlined(ctx, () => { ctx.moveTo(-4.4, -7.4); ctx.lineTo(-3.8, -13.4); ctx.quadraticCurveTo(0, -15.6, 1, -13.6); ctx.quadraticCurveTo(3.6, -14.8, 4.2, -12.4); ctx.lineTo(4.8, -7.4); ctx.closePath() }, vGradient(ctx, -15, -7, [[0, '#4a505c'], [1, '#2b2f38']]))
    ctx.fillStyle = skin; ctx.fillRect(-4.2, -10.6, 8.8, 3)
    outlined(ctx, () => ctx.ellipse(0.8, -7.4, 8.2, 1.5, 0.06, 0, Math.PI * 2), '#3b414c')
    return { canvas, density: d, pivot: { x: 11, y: 19 } }
}
function torso(skin: string, d: number): Art {
    const { canvas, ctx } = createArt(22, 22, d); ctx.translate(11, 18)
    outlined(ctx, () => { ctx.moveTo(-5.8, 3); ctx.lineTo(6, 3); ctx.lineTo(4.4, -5); ctx.lineTo(4.8, -13); ctx.lineTo(-4.8, -13); ctx.lineTo(-4.4, -5); ctx.closePath() }, cloth(ctx, -6, 6, COAT))
    outlined(ctx, () => ctx.rect(-4.8, -5.4, 9.8, 1.9), '#15181e', 0.4)
    outlined(ctx, () => { ctx.moveTo(-4.4, -13.6); ctx.lineTo(4.8, -13.6); ctx.lineTo(4.4, -10.4); ctx.lineTo(2.6, -10); ctx.lineTo(3.2, -4.6); ctx.lineTo(0.6, -4.8); ctx.lineTo(0.4, -10); ctx.lineTo(-4.4, -10.6); ctx.closePath() }, vGradient(ctx, -14, -5, [[0, shade(skin, 0.15)], [1, shade(skin, -0.25)]]), 0.5)
    return { canvas, density: d, pivot: { x: 11, y: 18 } }
}
function limb(d: number, w: number, h: number, px: number, py: number, t: number, l: number): Art {
    const { canvas, ctx } = createArt(w, h, d); ctx.translate(px, py)
    outlined(ctx, () => ctx.roundRect(-t / 2, -1.4, t, l, 1.8), cloth(ctx, -t / 2, t / 2, COAT))
    return { canvas, density: d, pivot: { x: px, y: py } }
}
function fore(skin: string, d: number): Art {
    const a = limb(d, 12, 13, 6, 1.8, 4.6, 7.4), ctx = a.canvas.getContext('2d')!
    outlined(ctx, () => ctx.arc(0.2, 7.2, 1.7, 0, 7), '#c9a78c', 0.5); ctx.fillStyle = skin; ctx.fillRect(-2.3, 4.4, 4.6, 1.4)
    return a
}
function thigh(d: number): Art {
    const { canvas, ctx } = createArt(12, 17, d); ctx.translate(6, 2)
    outlined(ctx, () => { ctx.moveTo(-2.8, -1.6); ctx.lineTo(3, -1.6); ctx.lineTo(3.4, 11); ctx.lineTo(-3.4, 11); ctx.closePath() }, cloth(ctx, -3.4, 3.4, '#262a33'))
    return { canvas, density: d, pivot: { x: 6, y: 2 } }
}
function shin(d: number): Art {
    const { canvas, ctx } = createArt(14, 17, d); ctx.translate(5, 2)
    outlined(ctx, () => ctx.rect(-1.9, -1, 3.8, 9.5), '#1c2028')
    outlined(ctx, () => { ctx.moveTo(-2.2, 8); ctx.lineTo(2.4, 8); ctx.quadraticCurveTo(6, 9, 6.6, 12); ctx.lineTo(-2.4, 12); ctx.closePath() }, '#0f1216', 0.5)
    return { canvas, density: d, pivot: { x: 5, y: 2 } }
}
