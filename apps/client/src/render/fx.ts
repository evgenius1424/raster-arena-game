import { beams, fxGlow, fxLight, fxSmoke, garland, renderer, shadows, trails, weather } from './app'
import { packAtlas, type Atlas, type Frame } from './atlas'
import { now as clockNow } from './clock'
import { pen } from './quads'
import { quality } from './quality'
import { visualRandom } from './random'
import type { Point } from '../themes/types'

export const fxStats = { emitted: 0, dropped: 0 }

const PICTURES = {
    glow: { width: 128, height: 128, paint: drawGlow },
    ring: { width: 128, height: 128, paint: drawRing },
    puff: { width: 96, height: 96, paint: drawPuff },
    mark: { width: 64, height: 64, paint: drawMark },
    spark: { width: 64, height: 16, paint: drawSpark },
    strip: { width: 64, height: 16, paint: drawStrip },
    soft: { width: 64, height: 64, paint: drawShade(0.32) },
    dense: { width: 64, height: 64, paint: drawShade(0.78) },
    paper: { width: 16, height: 10, paint: drawPaper },
    falloff: { width: 8, height: 32, paint: drawFalloff },
    flake: { width: 16, height: 16, paint: drawPath('M1 8A7 7 0 1 0 15 8A7 7 0 1 0 1 8Z') },
    petal: {
        width: 16,
        height: 16,
        paint: drawPath('M1 8Q4 2 12 3.4L15 6L13.4 8L15 10L12 12.6Q4 14 1 8Z'),
    },
    bubble: {
        width: 16,
        height: 16,
        paint: drawPath(
            'M1 8A7 7 0 1 0 15 8A7 7 0 1 0 1 8ZM2.6 8A5.400 5.400 0 1 1 13.400 8A5.400 5.400 0 1 1 2.600 8ZM4.400 6A1.600 1.600 0 1 0 7.600 6A1.600 1.600 0 1 0 4.400 6Z',
        ),
    },
    white: { width: 4, height: 4, paint: drawWhite },
}
const ATLAS_WIDTH = 512
const PARTICLES = ['glow', 'puff', 'spark', 'ring', 'paper'] as const

export type FxPicture = keyof typeof PICTURES
type ParticleTexture = (typeof PARTICLES)[number]
type ParticleLayer = 'glow' | 'smoke'
type Painter = (ctx: CanvasRenderingContext2D, width: number, height: number) => void

export interface ParticleSpec extends Point {
    tex?: ParticleTexture
    layer?: ParticleLayer
    add?: boolean
    low?: boolean
    vx?: number
    vy?: number
    gravity?: number
    drag?: number
    life?: number
    delay?: number
    expansion?: number
    size0?: number
    size1?: number
    alpha?: number
    fadeIn?: number
    color?: number
    rotation?: number
    spin?: number
    stretch?: number
}

const MAX_PARTICLES = 2048
const X = 0
const Y = 1
const VX = 2
const VY = 3
const GRAVITY = 4
const DRAG = 5
const LIFE = 6
const DELAY = 7
const AGE = 8
const EXPANSION = 9
const SIZE0 = 10
const SIZE1 = 11
const ALPHA = 12
const FADE_IN = 13
const COLOR = 14
const ROTATION = 15
const SPIN = 16
const STRETCH = 17
const TEXTURE = 18
const SMOKE = 19
const STRIDE = 20

export const FX = {} as Atlas<FxPicture>['textures']
export const FRAMES = {} as Atlas<FxPicture>['frames']

const particles = new Float32Array(MAX_PARTICLES * STRIDE)
const particleFrames: Frame[] = []
const particleRatios = PARTICLES.map((name) => PICTURES[name].height / PICTURES[name].width)
let count = 0
let lastTime = 0

export function initFxTextures() {
    const pictures = {} as Record<FxPicture, HTMLCanvasElement>
    for (const name of Object.keys(PICTURES) as FxPicture[]) pictures[name] = paint(PICTURES[name])
    const { source, frames, textures } = packAtlas(pictures, ATLAS_WIDTH)
    Object.assign(FX, textures)
    Object.assign(FRAMES, frames)
    PARTICLES.forEach((name, i) => (particleFrames[i] = frames[name]))
    for (const layer of [garland, weather, shadows, fxLight, fxSmoke, trails, fxGlow, beams])
        layer.setSource(source)
}

export function prepareFx() {
    renderer.texture.bind(FX.glow)
}

export function emit(p: ParticleSpec) {
    const layer = p.layer ?? (p.add === false ? 'smoke' : 'glow')
    if (layer === 'smoke' && !quality.fx.smoke) return
    const cap = quality.maxParticles
    if ((count >= cap && (p.low || count >= cap * 1.2)) || count >= MAX_PARTICLES) {
        fxStats.dropped++
        return
    }
    fxStats.emitted++
    const at = count++ * STRIDE
    const size = p.size0 ?? 8
    particles[at + X] = p.x
    particles[at + Y] = p.y
    particles[at + VX] = p.vx ?? 0
    particles[at + VY] = p.vy ?? 0
    particles[at + GRAVITY] = p.gravity ?? 0
    particles[at + DRAG] = p.drag ?? 1
    particles[at + LIFE] = p.life ?? 20
    particles[at + DELAY] = p.delay ?? 0
    particles[at + AGE] = 0
    particles[at + EXPANSION] = p.expansion ?? 1
    particles[at + SIZE0] = size
    particles[at + SIZE1] = p.size1 ?? size
    particles[at + ALPHA] = p.alpha ?? 1
    particles[at + FADE_IN] = p.fadeIn ?? 0
    particles[at + COLOR] = p.color ?? 0xffffff
    particles[at + ROTATION] = p.rotation ?? visualRandom() * Math.PI * 2
    particles[at + SPIN] = p.spin ?? 0
    particles[at + STRETCH] = p.stretch ?? 0
    particles[at + TEXTURE] = PARTICLES.indexOf(p.tex ?? 'glow')
    particles[at + SMOKE] = layer === 'smoke' ? 1 : 0
}

export function burst(count: number, make: (index: number) => ParticleSpec) {
    for (let i = 0; i < count; i++) emit(make(i))
}

export function updateFx() {
    const now = clockNow()
    const dt = lastTime ? Math.min(50, now - lastTime) / 16.67 : 1
    lastTime = now
    fxGlow.clear()
    fxSmoke.clear()
    for (let i = count - 1; i >= 0; i--) {
        const at = i * STRIDE
        if (particles[at + DELAY] > 0) {
            particles[at + DELAY] -= dt
            continue
        }
        particles[at + AGE] += dt
        if (particles[at + AGE] >= particles[at + LIFE]) {
            const last = --count * STRIDE
            particles.copyWithin(at, last, last + STRIDE)
            continue
        }
        const k = Math.pow(particles[at + DRAG], dt)
        particles[at + VX] *= k
        particles[at + VY] = particles[at + VY] * k + particles[at + GRAVITY] * dt
        particles[at + X] += particles[at + VX] * dt
        particles[at + Y] += particles[at + VY] * dt
        particles[at + ROTATION] += particles[at + SPIN] * dt
        draw(at)
    }
    fxGlow.upload()
    fxSmoke.upload()
}

export function particleCount() {
    return count
}

export function rand(min: number, max: number) {
    return min + visualRandom() * (max - min)
}

function draw(at: number) {
    const t = particles[at + AGE] / particles[at + LIFE]
    const texture = particles[at + TEXTURE]
    const vx = particles[at + VX]
    const vy = particles[at + VY]
    const stretch = particles[at + STRETCH]
    const fadeIn = particles[at + FADE_IN]
    const size0 = particles[at + SIZE0]
    const left = 1 - Math.min(1, t / particles[at + EXPANSION])
    const size = size0 + (particles[at + SIZE1] - size0) * (1 - left * left)
    pen.x = particles[at + X]
    pen.y = particles[at + Y]
    pen.anchorX = pen.anchorY = 0.5
    pen.height = size * particleRatios[texture]
    pen.alpha = particles[at + ALPHA] * (1 - t) * (fadeIn > 0 ? Math.min(1, t / fadeIn) : 1)
    if (stretch > 0) {
        pen.width = size * (1 + Math.sqrt(vx * vx + vy * vy) * stretch)
        pen.rotation = Math.atan2(vy, vx)
    } else {
        pen.width = size
        pen.rotation = particles[at + ROTATION]
    }
    const smoke = particles[at + SMOKE] === 1
    const layer = smoke ? fxSmoke : fxGlow
    layer.quad(particleFrames[texture], particles[at + COLOR], !smoke)
}

function paint({ width, height, paint }: { width: number; height: number; paint: Painter }) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    paint(canvas.getContext('2d')!, width, height)
    return canvas
}

function drawGlow(ctx: CanvasRenderingContext2D, w: number) {
    const c = w / 2
    const g = ctx.createRadialGradient(c, c, 0, c, c, c)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(0.15, 'rgba(255,255,255,0.75)')
    g.addColorStop(0.4, 'rgba(255,255,255,0.25)')
    g.addColorStop(0.7, 'rgba(255,255,255,0.06)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, w)
}

function drawPuff(ctx: CanvasRenderingContext2D, w: number) {
    const c = w / 2
    for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2
        const r = c * (0.32 + ((i * 7) % 5) * 0.04)
        const x = c + Math.cos(a) * c * 0.26
        const y = c + Math.sin(a) * c * 0.26
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, 'rgba(255,255,255,0.5)')
        g.addColorStop(0.6, 'rgba(255,255,255,0.25)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, w)
    }
}

function drawSpark(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.7, 'rgba(255,255,255,0.8)')
    g.addColorStop(1, 'rgba(255,255,255,1)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(w / 2, h / 2, w / 2, h / 4, 0, 0, Math.PI * 2)
    ctx.fill()
}

function drawPaper(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.fillStyle = 'white'
    ctx.fillRect(1, 1, w - 2, h - 2)
}

function drawRing(ctx: CanvasRenderingContext2D, w: number) {
    const c = w / 2
    const g = ctx.createRadialGradient(c, c, c * 0.55, c, c, c)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.6, 'rgba(255,255,255,0.9)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, w)
}

function drawStrip(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'white')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(0, h / 2)
    ctx.lineTo(w, 0)
    ctx.lineTo(w, h)
    ctx.fill()
}

function drawMark(ctx: CanvasRenderingContext2D, w: number) {
    const c = w / 2
    const g = ctx.createRadialGradient(c, c, 0, c, c, c)
    g.addColorStop(0, '#fffffff2')
    g.addColorStop(0.52, '#ffffffbd')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, w)
}

function drawShade(middle: number): Painter {
    return (ctx, w) => {
        const c = w / 2
        const g = ctx.createRadialGradient(c, c, 0, c, c, c)
        g.addColorStop(0, '#03020a')
        g.addColorStop(0.45, `rgba(3,2,10,${middle})`)
        g.addColorStop(1, 'rgba(3,2,10,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, w)
    }
}

function drawFalloff(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, 'white')
    g.addColorStop(0.22, 'rgba(255,255,255,0.65)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
}

function drawPath(path: string): Painter {
    return (ctx) => {
        ctx.fillStyle = 'white'
        ctx.fill(new Path2D(path))
    }
}

function drawWhite(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, w, h)
}
