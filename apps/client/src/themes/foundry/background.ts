import { createRng, ditherStep, fbm, PixelBuffer, mix } from '@game/sprites'
import { P } from './palette'

const W = 512
const H = 256

export function foundryFarBackground(seed: number): PixelBuffer {
    const buf = new PixelBuffer(W, H)
    const rng = createRng(seed ^ 0x51f)
    buf.forEach((x, y) => {
        const n = fbm(x / 64, y / 48, seed, 3)
        return P.far[ditherStep(n * 0.9, P.far.length, x, y)]
    })
    for (let i = 0; i < 3; i++)
        drawLattice(buf, Math.floor(i * (W / 3) + rng() * 60), 6 + Math.floor(rng() * 6))
    for (let i = 0; i < 2; i++) drawCatwalk(buf, Math.floor(40 + rng() * (H - 80)))
    for (let i = 0; i < 26; i++) {
        const x = Math.floor(rng() * W)
        const y = Math.floor(rng() * H)
        const c = rng() < 0.6 ? P.amberGlow : P.cyanGlow
        buf.set(x, y, mix(P.far[1]!, c, 0.55))
        if (rng() < 0.3) buf.set(x + 1, y, mix(P.far[1]!, c, 0.25))
    }
    return buf
}

function drawLattice(buf: PixelBuffer, x0: number, width: number) {
    const beam = P.wall[1]!
    const edge = P.wall[2]!
    for (const x of [x0, x0 + width]) {
        buf.vline(x, 0, H - 1, beam)
        buf.vline(x + 1, 0, H - 1, edge)
    }
    for (let y = 0; y < H; y += width * 2) {
        buf.line(x0, y, x0 + width, y + width, beam)
        buf.line(x0 + width, y + width, x0, y + width * 2, beam)
    }
}

function drawCatwalk(buf: PixelBuffer, y: number) {
    buf.hline(0, W - 1, y, P.wall[2]!)
    buf.hline(0, W - 1, y + 1, P.wall[1]!)
    buf.hline(0, W - 1, y + 6, P.wall[1]!)
    for (let x = 0; x < W; x += 8) buf.vline(x, y + 1, y + 6, P.wall[1]!)
}
