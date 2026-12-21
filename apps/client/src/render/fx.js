import * as PIXI from 'pixi.js'
import { fxGlow, fxLight, fxSmoke } from './app'
import { now as clockNow } from './clock'
import { quality } from './quality'
import { visualRandom } from './random'

export const FX = { glow: null, puff: null, spark: null, ring: null }
export const fxStats = { emitted: 0, dropped: 0 }

const TEX_SIZE = { glow: 128, puff: 96, spark: 64, ring: 128 }
const particles = []
const pools = { glow: [], smoke: [], light: [] }
const LAYERS = { glow: () => fxGlow, smoke: () => fxSmoke, light: () => fxLight }
let lastTime = 0

export function initFxTextures() {
    FX.glow = texture(TEX_SIZE.glow, TEX_SIZE.glow, drawGlow)
    FX.puff = texture(TEX_SIZE.puff, TEX_SIZE.puff, drawPuff)
    FX.spark = texture(TEX_SIZE.spark, 16, drawSpark)
    FX.ring = texture(TEX_SIZE.ring, TEX_SIZE.ring, drawRing)
}

export function emit(p) {
    const layer = p.layer ?? (p.add === false ? 'smoke' : 'glow')
    if (layer === 'light' && !quality.fx.lights) return
    if (layer === 'smoke' && !quality.fx.smoke) return
    const cap = quality.maxParticles
    if (particles.length >= cap && (p.low || particles.length >= cap * 1.2)) {
        fxStats.dropped++
        return
    }
    fxStats.emitted++
    particles.push({
        tex: p.tex ?? 'glow',
        layer,
        x: p.x,
        y: p.y,
        vx: p.vx ?? 0,
        vy: p.vy ?? 0,
        gravity: p.gravity ?? 0,
        drag: p.drag ?? 1,
        life: p.life ?? 20,
        delay: p.delay ?? 0,
        age: 0,
        size0: p.size0 ?? 8,
        size1: p.size1 ?? p.size0 ?? 8,
        alpha: p.alpha ?? 1,
        fadeIn: p.fadeIn ?? 0,
        color: p.color ?? 0xffffff,
        rotation: p.rotation ?? visualRandom() * Math.PI * 2,
        spin: p.spin ?? 0,
        stretch: p.stretch ?? 0,
    })
}

export function light(x, y, size, color, alpha, life) {
    emit({ x, y, layer: 'light', size0: size, size1: size * 1.1, color, alpha, life, rotation: 0 })
}

export function burst(count, make) {
    for (let i = 0; i < count; i++) emit(make(i))
}

export function updateFx() {
    const now = clockNow()
    const dt = lastTime ? Math.min(50, now - lastTime) / 16.67 : 1
    lastTime = now
    hide(pools.glow)
    hide(pools.smoke)
    hide(pools.light)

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
}

export function particleCount() {
    return particles.length
}

export function clearFx() {
    particles.length = 0
}

export function rand(min, max) {
    return min + visualRandom() * (max - min)
}

function draw(p) {
    const t = p.age / p.life
    const sprite = take(pools[p.layer], LAYERS[p.layer](), p.layer !== 'smoke')
    const tex = FX[p.tex]
    if (sprite.texture !== tex) sprite.texture = tex
    const size = p.size0 + (p.size1 - p.size0) * easeOut(t)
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

function take(pool, layer, additive) {
    for (let i = pool.cursor ?? 0; i < pool.length; i++) {
        const s = pool[i]
        if (!s.visible) {
            s.visible = true
            pool.cursor = i + 1
            return s
        }
    }
    const s = new PIXI.Sprite(FX.glow)
    s.anchor.set(0.5)
    if (additive) s.blendMode = 'add'
    pool.push(s)
    layer.addChild(s)
    pool.cursor = pool.length
    return s
}

function hide(pool) {
    for (const s of pool) s.visible = false
    pool.cursor = 0
}

function easeOut(t) {
    return 1 - (1 - t) * (1 - t)
}

function texture(w, h, paint) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    paint(canvas.getContext('2d'), w, h)
    const tex = PIXI.Texture.from(canvas)
    tex.source.scaleMode = 'linear'
    return tex
}

function drawGlow(ctx, w) {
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

function drawPuff(ctx, w) {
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

function drawSpark(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, w, 0)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.7, 'rgba(255,255,255,0.8)')
    g.addColorStop(1, 'rgba(255,255,255,1)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(w / 2, h / 2, w / 2, h / 4, 0, 0, Math.PI * 2)
    ctx.fill()
}

function drawRing(ctx, w) {
    const c = w / 2
    const g = ctx.createRadialGradient(c, c, c * 0.55, c, c, c)
    g.addColorStop(0, 'rgba(255,255,255,0)')
    g.addColorStop(0.6, 'rgba(255,255,255,0.9)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, w)
}
