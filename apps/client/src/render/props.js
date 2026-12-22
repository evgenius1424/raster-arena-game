import { artSprite } from './textures'
import { visualRandom } from './random'
import { now } from './clock'
import { quality } from './quality'
import { activeTheme } from '../themes/active'
import { push, swing } from './swing'

let props = [],
    lamps = [],
    grid,
    last

export function mountProps(layer, map, live, canvas) {
    grid = map
    props = live.props
    last = now()
    lamps = live.lamps
    cacheSteadyLamps(canvas)
    for (let i = 0; i < lamps.length; i++) {
        const lamp = lamps[i]
        lamp.sprite = artSprite(lamp.art)
        lamp.sprite.position.set(lamp.x, lamp.y)
        lamp.sprite.visible = false
        layer.addChild(lamp.sprite)
        lamp.start = -Infinity
        lamp.duration = 1
        lamp.depth = 0
        lamp.next = i < 2 ? last + 5000 + visualRandom() * 12000 : Infinity
    }
    for (const p of props) {
        if (p.chains) {
            p.links = artSprite(p.chains)
            p.links.position.set(p.x, p.y)
            layer.addChild(p.links)
        }
        p.sprite = artSprite(p.art)
        p.sprite.position.set(p.x, p.y)
        p.angle = p.speed = 0
        p.nextNudge = last
        layer.addChild(p.sprite)
    }
}

export function blastProps(x, y, radius) {
    if (!quality.fx.props) return
    const time = now()
    for (const lamp of lamps) {
        const d = Math.hypot(lamp.x - x, lamp.y - y)
        if (d < radius * 1.6) dip(lamp, time, 0.5 - (0.18 * d) / radius, 390)
    }
    for (const p of props) push(p, grid, x, y, radius * 1.8, radius / 64)
}

export function nudgeProps(x, y) {
    if (!quality.fx.props) return
    const time = now()
    for (const p of props) {
        if (
            time < p.nextNudge ||
            Math.abs(x - p.x) > 30 ||
            Math.abs(y - p.y - p.length * 0.75) > 30
        )
            continue
        push(p, grid, x, y, 30, 0.12)
        p.nextNudge = time + 300
    }
}

export function drawProps() {
    const time = now(),
        dt = Math.max(0, time - last) / 1000
    last = time
    for (const lamp of lamps) {
        if (!quality.fx.props) {
            lamp.sprite.alpha = 0
            lamp.sprite.visible = false
            lamp.start = -Infinity
            continue
        }
        if (time >= lamp.next) {
            dip(lamp, time, 0.24 + visualRandom() * 0.13, 90 + visualRandom() * 100)
            lamp.next = time + 8000 + visualRandom() * 16000
        }
        const remaining = Math.max(0, 1 - (time - lamp.start) / lamp.duration)
        lamp.sprite.visible = remaining > 0
        lamp.sprite.alpha = lamp.depth * remaining * remaining
    }
    const rain = activeTheme.weather && quality.fx.rain
    for (const p of props) {
        if (!quality.fx.props) p.angle = p.speed = 0
        else if (p.speed || p.angle) swing(p, dt)
        const a = p.angle + (rain && quality.fx.props ? 0.015 * Math.sin(time * 0.002 + p.x) : 0)
        if (p.links) {
            const length = p.links.height
            p.links.skew.x = -a
            p.sprite.position.set(p.x - length * Math.sin(a), p.y + length * (Math.cos(a) - 1))
        } else if (p.cable) {
            p.sprite.skew.x = -a
            p.sprite.scale.y = (1 + a * 0.45) / p.art.density
        } else p.sprite.rotation = a
    }
}

function dip(lamp, time, depth, duration) {
    if (time - lamp.start < 340) return
    lamp.start = time
    lamp.depth = depth
    lamp.duration = duration
}

// Cache full brightness. Each live pool fades the unlit artwork back in under its own mask.
function cacheSteadyLamps(canvas) {
    const c = canvas.getContext('2d')
    c.save()
    c.resetTransform()
    for (const { art, x, y, add } of lamps) {
        const left = (x - art.pivot.x) * art.density
        const top = (y - art.pivot.y) * art.density
        const pool = art.canvas
        const mask = pool.getContext('2d')
        mask.resetTransform()
        const dark = document.createElement('canvas')
        dark.width = pool.width
        dark.height = pool.height
        dark.getContext('2d').drawImage(canvas, -left, -top)
        c.globalCompositeOperation = add ? 'lighter' : 'source-over'
        c.drawImage(pool, left, top)
        mask.globalCompositeOperation = 'lighter'
        mask.drawImage(pool, 0, 0)
        mask.drawImage(pool, 0, 0)
        mask.globalCompositeOperation = 'source-in'
        mask.drawImage(dark, 0, 0)
    }
    c.restore()
}
