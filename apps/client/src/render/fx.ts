import * as PIXI from 'pixi.js'
import { fxGlow, fxSmoke } from './app'
import { now as clockNow } from './clock'
import { quality } from './quality'
import { visualRandom } from './random'
import type { Point } from '../themes/types'

export const fxStats = { emitted: 0, dropped: 0 }

const TEX_SIZE = { glow: 128, puff: 96, spark: 64, ring: 128, paper: 16 }

type ParticleTexture = keyof typeof TEX_SIZE
type ParticleLayer = 'glow' | 'smoke'
type Painter = (ctx: CanvasRenderingContext2D, width: number, height: number) => void
type SpritePool = PIXI.Sprite[] & { cursor: number }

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

type Particle = Required<Omit<ParticleSpec, 'add' | 'low'>> & { age: number }

export const FX = {} as Record<ParticleTexture | 'strip', PIXI.Texture>

const particles: Particle[] = [],
    spare: Particle[] = []
const pools = { glow: createPool(), smoke: createPool() }
const LAYERS = { glow: () => fxGlow, smoke: () => fxSmoke }
let lastTime = 0

export function initFxTextures() {
    FX.strip = texture(64, 16, drawStrip)
    FX.glow = texture(TEX_SIZE.glow, TEX_SIZE.glow, drawGlow)
    FX.puff = texture(TEX_SIZE.puff, TEX_SIZE.puff, drawPuff)
    FX.spark = texture(TEX_SIZE.spark, 16, drawSpark)
    FX.paper = texture(TEX_SIZE.paper, 10, drawPaper)
    FX.ring = texture(TEX_SIZE.ring, TEX_SIZE.ring, drawRing)
}

export function emit(p: ParticleSpec) {
    const layer = p.layer ?? (p.add === false ? 'smoke' : 'glow')
    if (layer === 'smoke' && !quality.fx.smoke) return
    const cap = quality.maxParticles
    if (particles.length >= cap && (p.low || particles.length >= cap * 1.2)) {
        fxStats.dropped++
        return
    }
    fxStats.emitted++
    const record = spare.pop() ?? ({} as Particle)
    record.tex = p.tex ?? 'glow'
    record.layer = layer
    record.x = p.x
    record.y = p.y
    record.vx = p.vx ?? 0
    record.vy = p.vy ?? 0
    record.gravity = p.gravity ?? 0
    record.drag = p.drag ?? 1
    record.life = p.life ?? 20
    record.delay = p.delay ?? 0
    record.age = 0
    record.expansion = p.expansion ?? 1
    record.size0 = p.size0 ?? 8
    record.size1 = p.size1 ?? p.size0 ?? 8
    record.alpha = p.alpha ?? 1
    record.fadeIn = p.fadeIn ?? 0
    record.color = p.color ?? 0xffffff
    record.rotation = p.rotation ?? visualRandom() * Math.PI * 2
    record.spin = p.spin ?? 0
    record.stretch = p.stretch ?? 0
    particles.push(record)
}

export function burst(count: number, make: (index: number) => ParticleSpec) {
    for (let i = 0; i < count; i++) emit(make(i))
}

export function updateFx() {
    const now = clockNow()
    const dt = lastTime ? Math.min(50, now - lastTime) / 16.67 : 1
    lastTime = now
    pools.glow.cursor = pools.smoke.cursor = 0

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        if (p.delay > 0) {
            p.delay -= dt
            continue
        }
        p.age += dt
        if (p.age >= p.life) {
            particles[i] = particles[particles.length - 1]
            particles.pop()
            spare.push(p)
            continue
        }
        const k = Math.pow(p.drag, dt)
        p.vx *= k
        p.vy = p.vy * k + p.gravity * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rotation += p.spin * dt
        draw(p)
    }
    hideTail(pools.glow)
    hideTail(pools.smoke)
}

export function particleCount() {
    return particles.length
}

export function rand(min: number, max: number) {
    return min + visualRandom() * (max - min)
}

function draw(p: Particle) {
    const t = p.age / p.life
    const sprite = take(pools[p.layer], LAYERS[p.layer](), p.layer !== 'smoke')
    const tex = FX[p.tex]
    if (sprite.texture !== tex) sprite.texture = tex
    const size = p.size0 + (p.size1 - p.size0) * easeOut(Math.min(1, t / p.expansion))
    const base = size / TEX_SIZE[p.tex]
    sprite.x = p.x
    sprite.y = p.y
    sprite.tint = p.color
    const fadeIn = p.fadeIn > 0 ? Math.min(1, t / p.fadeIn) : 1
    sprite.alpha = p.alpha * fadeIn * (1 - t)
    if (p.stretch > 0) {
        const speed = Math.hypot(p.vx, p.vy)
        sprite.rotation = Math.atan2(p.vy, p.vx)
        sprite.scale.set(base * (1 + speed * p.stretch), base)
    } else {
        sprite.rotation = p.rotation
        sprite.scale.set(base)
    }
}

function createPool(): SpritePool {
    return Object.assign([], { cursor: 0 })
}

function take(pool: SpritePool, layer: PIXI.Container, additive: boolean) {
    const index = pool.cursor++
    if (index < pool.length) {
        const sprite = pool[index]
        sprite.visible = true
        return sprite
    }
    const s = new PIXI.Sprite(FX.glow)
    s.anchor.set(0.5)
    if (additive) s.blendMode = 'add'
    pool.push(s)
    layer.addChild(s)
    return s
}

function hideTail(pool: SpritePool) {
    for (let i = pool.cursor; i < pool.length && pool[i].visible; i++) pool[i].visible = false
}

function easeOut(t: number) {
    return 1 - (1 - t) * (1 - t)
}

function texture(w: number, h: number, paint: Painter) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    paint(canvas.getContext('2d')!, w, h)
    const tex = PIXI.Texture.from(canvas)
    tex.source.scaleMode = 'linear'
    return tex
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
