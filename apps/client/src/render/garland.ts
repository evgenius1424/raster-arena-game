import { Color } from 'pixi.js'
import { hypot } from '../core/math'
import { garland } from './app'
import { now } from './clock'
import { FRAMES } from './fx'
import { pen } from './quads'
import { quality } from './quality'
import { twinkle, type Light } from './twinkle'
import type { Bulb, Point } from '../themes/types'

const GLOW = 17
const CORE = 5
const CORE_COLOR = 0xffffff
const DARK_MS = 900
const RELIGHT_MS = 1400

interface GarlandLight extends Point, Light {
    color: number
}

let lights: GarlandLight[] = []

export function mountGarland(bulbs: Bulb[]) {
    lights = bulbs.map(({ x, y, color }, i) => ({
        x,
        y,
        phase: i * 2.4,
        out: -Infinity,
        back: 0,
        color: new Color(color).toNumber(),
    }))
}

export function blastGarland(x: number, y: number, radius: number) {
    if (!quality.fx.props) return
    for (const light of lights) {
        const distance = hypot(light.x - x, light.y - y)
        if (distance > radius * 1.6) continue
        light.out = now()
        light.back = DARK_MS + (distance / radius) * RELIGHT_MS
    }
}

export function drawGarland() {
    const time = now()
    garland.clear()
    pen.anchorX = pen.anchorY = 0.5
    pen.rotation = 0
    for (let i = 0; i < lights.length; i++) {
        const light = lights[i]
        const level = quality.fx.props ? twinkle(time, light) : 0.7
        pen.x = light.x
        pen.y = light.y
        pen.width = pen.height = GLOW
        pen.alpha = level * 0.75
        garland.quad(FRAMES.glow, light.color, true)
        pen.width = pen.height = CORE
        pen.alpha = level * 0.8
        garland.quad(FRAMES.glow, CORE_COLOR, true)
    }
    garland.upload()
}
