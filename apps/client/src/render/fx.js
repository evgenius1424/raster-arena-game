import * as PIXI from 'pixi.js'
import { fxGlow, fxSmoke } from './app'
import { now as clockNow } from './clock'
import { quality } from './quality'
import { visualRandom } from './random'

export const FX = { strip: null, glow: null, puff: null, spark: null, ring: null, paper: null }
export const fxStats = { emitted: 0, dropped: 0 }

const TEX_SIZE = { glow: 128, puff: 96, spark: 64, ring: 128, paper: 16 }
const particles = [],
    spare = []
const pools = { glow: [], smoke: [] }
const LAYERS = { glow: () => fxGlow, smoke: () => fxSmoke }
let lastTime = 0
const packed = new URLSearchParams(location.search).get('pc') === '1'
const swarms = {}
let atlas = null

export function initFxTextures() {
    FX.strip = texture(64, 16, drawStrip)
    FX.glow = texture(TEX_SIZE.glow, TEX_SIZE.glow, drawGlow)
    FX.puff = texture(TEX_SIZE.puff, TEX_SIZE.puff, drawPuff)
    FX.spark = texture(TEX_SIZE.spark, 16, drawSpark)
    FX.paper = texture(TEX_SIZE.paper, 10, drawPaper)
    FX.ring = texture(TEX_SIZE.ring, TEX_SIZE.ring, drawRing)
}

export function emit(p) {
    const layer = p.layer ?? (p.add === false ? 'smoke' : 'glow')
    if (layer === 'smoke' && !quality.fx.smoke) return
    const cap = quality.maxParticles
    if (particles.length >= cap && (p.low || particles.length >= cap * 1.2)) {
        fxStats.dropped++
        return
    }
    fxStats.emitted++
    const record = spare.pop() ?? {}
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

export function burst(count, make) {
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
    if (packed) return flushSwarms()
    hideTail(pools.glow)
    hideTail(pools.smoke)
}

function flushSwarms() {
    for (const name of ['glow', 'smoke']) {
        const swarm = swarms[name]
        if (!swarm) continue
        const list = swarm.box.particleChildren
        const count = pools[name].cursor
        while (list.length < count) list.push(swarm.all[list.length])
        list.length = count
        swarm.box.update()
    }
}

function takePacked(name) {
    atlas ??= buildAtlas()
    const swarm = (swarms[name] ??= createSwarm(name))
    const index = pools[name].cursor++
    return (swarm.all[index] ??= new PIXI.Particle({
        texture: atlas.glow,
        anchorX: 0.5,
        anchorY: 0.5,
    }))
}

function createSwarm(name) {
    const box = new PIXI.ParticleContainer({
        dynamicProperties: { vertex: true, position: true, rotation: true, uvs: true, color: true },
        texture: atlas.glow,
        roundPixels: false,
    })
    if (name === 'glow') box.blendMode = 'add'
    LAYERS[name]().addChild(box)
    return { box, all: [] }
}

function buildAtlas() {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    const spots = {
        glow: [0, 0],
        ring: [132, 0],
        puff: [264, 0],
        spark: [364, 0],
        paper: [364, 20],
    }
    const source = PIXI.Texture.from(canvas).source
    source.scaleMode = 'linear'
    const out = {}
    for (const [name, [x, y]] of Object.entries(spots)) {
        const { resource, width, height } = FX[name].source
        ctx.drawImage(resource, x, y)
        out[name] = new PIXI.Texture({ source, frame: new PIXI.Rectangle(x, y, width, height) })
    }
    source.update()
    return out
}

export function particleCount() {
    return particles.length
}

export function rand(min, max) {
    return min + visualRandom() * (max - min)
}

function draw(p) {
    const t = p.age / p.life
    const sprite = packed
        ? takePacked(p.layer)
        : take(pools[p.layer], LAYERS[p.layer](), p.layer !== 'smoke')
    const tex = packed ? atlas[p.tex] : FX[p.tex]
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
        setScale(sprite, base * (1 + speed * p.stretch), base)
    } else {
        sprite.rotation = p.rotation
        setScale(sprite, base, base)
    }
}

function setScale(sprite, x, y) {
    if (!packed) return sprite.scale.set(x, y)
    sprite.scaleX = x
    sprite.scaleY = y
}

function take(pool, layer, additive) {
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

function hideTail(pool) {
    for (let i = pool.cursor; i < pool.length && pool[i].visible; i++) pool[i].visible = false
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

function drawPaper(ctx, w, h) {
    ctx.fillStyle = 'white'
    ctx.fillRect(1, 1, w - 2, h - 2)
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

function drawStrip(ctx, w, h) {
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
