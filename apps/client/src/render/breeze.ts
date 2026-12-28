import type { Container } from 'pixi.js'
import { Projectiles } from '../game/projectiles'
import type { LiveMap, Point, SolidGrid } from '../themes/types'
import { theme } from './app'
import { packAtlas } from './atlas'
import { now } from './clock'
import { quality } from './quality'
import { corners, pen, Quads } from './quads'
import { shownRigs } from './sprites'
import type { Pendulum } from './swing'

const calm = matchMedia('(prefers-reduced-motion: reduce)')

export function mountBreeze(layer: Container, map: SolidGrid, live: LiveMap) {
    if (!live.breeze) return
    const pictures: Record<string, HTMLCanvasElement> = {}
    const pieces = live.breeze.map(({ kind, canvas, density, x, y, pin }, i) => {
        pictures[i] = canvas
        const w = canvas.width / density,
            h = canvas.height / density
        const col = Math.floor(x / map.tileW),
            row = Math.floor((y - 2) / map.tileH)
        const sheltered = kind === 'grass' && (map.solid(col - 1, row) || map.solid(col, row - 1))
        const exposure = (sheltered ? 0.55 : 1) * (y > (map.rows * map.tileH) / 2 ? 0.68 : 1)
        const lag = kind === 'ivy' ? 350 : kind === 'grass' ? 0 : 160
        return {
            kind,
            x,
            y,
            w,
            h,
            pin,
            exposure,
            pressed: -Infinity,
            quiet: 1,
            wind: sample(x, y, lag, 1400),
        }
    })
    const banners = live.props
        .filter((p) => p.hem)
        .map((p, i) => {
            const key = 'cloth' + i
            pictures[key] = p.art.canvas
            return { key, p: p as typeof p & Pendulum, quiet: 1 }
        })
    if (!pieces.length && !banners.length) return
    const atlas = packAtlas(pictures, 1024)
    const cloth = banners.map(({ key, p, quiet }) => {
        const frame = atlas.frames[key]
        const split = frame.top + ((frame.bottom - frame.top) * p.hem!) / p.length
        return {
            p,
            quiet,
            wind: sample(p.x, p.y, 810, 2050),
            upper: { ...frame, bottom: split },
            lower: { ...frame, top: split },
        }
    })
    const batch = new Quads(pieces.length + cloth.length * 2)
    batch.setSource(atlas.source)
    layer.addChild(batch)
    batch.once('destroyed', () => atlas.source.destroy())
    const clock = { time: now(), enabled: false }
    return (items: readonly (Point & { active: boolean })[]) => {
        const time = now(),
            enabled = quality.fx.props && !calm.matches
        const blend = 1 - Math.exp(-Math.max(0, time - clock.time) / 110)
        clock.time = time
        clock.enabled = enabled
        const { hipY, thigh, shin } = theme.sizes
        batch.clear()
        // Each pool precedes its three wicks in the bake. Sample the draft once per niche.
        let draft = 0
        for (let i = 0; i < pieces.length; i++) {
            const a = pieces[i]
            const { x, y, w, h, kind } = a
            const grass = kind === 'grass',
                ivy = kind === 'ivy'
            let near = false
            for (let j = 0; j < shownRigs.length; j++) {
                const { pose, motion: m, last } = shownRigs[j]
                if (last?.dead || Math.abs(x - pose.x) > 36) continue
                const feet = pose.y + hipY + thigh + shin
                if (Math.abs(y - feet + 14) < 45) near = true
                if (!grass || !enabled || !m.grounded || Math.abs(y - feet - 0.8) > 1.5) continue
                const dx = (x - pose.x) * pose.side,
                    reach = (w - 4) * 0.5 + 2
                if (
                    (m.front.y < 0.6 && Math.abs(dx - m.front.x) < reach) ||
                    (m.back.y < 0.6 && Math.abs(dx - m.back.x) < reach)
                )
                    a.pressed = time
            }
            if (!enabled) a.pressed = -Infinity
            a.quiet += ((near || busy(a, items) ? 0.23 : 1) - a.quiet) * blend
            gust(clock, a.wind)
            const wind = kind === 'flame' ? draft : a.wind.value * a.exposure * a.quiet
            if (kind === 'warmth') draft = wind
            const release = Math.min(1, (time - a.pressed) / 850)
            const fold = 1 - release * release * (3 - 2 * release)
            const pin = a.pin
            const slope = grass
                ? -0.115 * wind * (1 - fold)
                : ivy
                  ? (1.05 * wind) / h
                  : kind === 'flame'
                    ? -0.08 * wind
                    : 0
            const scale = 1 - 0.32 * fold
            const left = x - w / 2
            corners[0] = left - pin * slope
            corners[2] = corners[0] + w
            corners[4] = left + w + (h - pin) * slope
            corners[6] = corners[4] - w
            corners[1] = corners[3] = y - pin * scale
            corners[5] = corners[7] = y + (h - pin) * scale
            pen.alpha = kind === 'warmth' ? Math.abs(wind) * 0.03 : 1
            batch.shape(atlas.frames[i], 0xffffff, false)
        }
        pen.alpha = 1
        for (let i = 0; i < cloth.length; i++) {
            const a = cloth[i],
                p = a.p
            let near = busy(p, items)
            for (let j = 0; j < shownRigs.length; j++) {
                const pose = shownRigs[j].pose
                if (Math.abs(pose.x - p.x) < 40 && Math.abs(pose.y - p.y - 20) < 55) near = true
            }
            a.quiet += ((near ? 0.2 : 1) - a.quiet) * blend
            gust(clock, a.wind)
            const bend = a.wind.value * a.quiet * (p.y > (map.rows * map.tileH) / 2 ? 0.8 : 1.28)
            const c = Math.cos(p.angle),
                s = Math.sin(p.angle),
                half = p.art.pivot.x,
                seam = p.hem!
            corners[0] = p.x - half * c
            corners[1] = p.y - half * s
            corners[2] = p.x + half * c
            corners[3] = p.y + half * s
            corners[4] = corners[2] - seam * s
            corners[5] = corners[3] + seam * c
            corners[6] = corners[0] - seam * s
            corners[7] = corners[1] + seam * c
            batch.shape(a.upper, 0xffffff, false)
            corners[0] = corners[6]
            corners[1] = corners[7]
            corners[2] = corners[4]
            corners[3] = corners[5]
            const dx = bend * c - (p.length - seam) * s,
                dy = bend * s + (p.length - seam) * c
            corners[4] += dx
            corners[5] += dy
            corners[6] += dx
            corners[7] += dy
            batch.shape(a.lower, 0xffffff, false)
        }
        batch.upload()
    }
}

function busy(p: Point, items: readonly (Point & { active: boolean })[]) {
    const shots = Projectiles.getAll()
    for (let i = 0; i < shots.length; i++)
        if (Math.abs(shots[i].x - p.x) < 35 && Math.abs(shots[i].y - p.y) < 40) return true
    for (let i = 0; i < items.length; i++)
        if (items[i].active && Math.abs(items[i].x - p.x) < 28 && Math.abs(items[i].y - p.y) < 36)
            return true
    return false
}

function sample(x: number, y: number, lag: number, duration: number) {
    return { travel: lag + x * 1.35 + y * 0.23, phase: x * 0.17 + y * 0.09, duration, value: 0.5 }
}

function gust(clock: { time: number; enabled: boolean }, wind: ReturnType<typeof sample>) {
    wind.value = 0
    if (!clock.enabled) return
    const t = clock.time - wind.travel
    const cycle = Math.floor(t / 5200)
    // Vary the onset within each window, leaving enough time for the hem to settle.
    const delay = Math.abs((cycle * 733) % 1351)
    const phase = (t - cycle * 5200 - delay) / wind.duration
    if (phase <= 0 || phase >= 1) return
    const envelope = Math.sin(Math.PI * phase)
    wind.value =
        (cycle % 2 ? -1 : 1) *
        envelope *
        envelope *
        (0.86 + 0.14 * Math.sin(wind.phase + phase * 8))
}
