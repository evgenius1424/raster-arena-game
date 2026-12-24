import { hypot } from '../core/math'
import { Container, Sprite, type ColorSource } from 'pixi.js'
import { garland } from './app'
import { now } from './clock'
import { FX } from './fx'
import { quality } from './quality'
import { twinkle, type Light } from './twinkle'
import type { Bulb, Point } from '../themes/types'

const GLOW = 17
const CORE = 5
const DARK_MS = 900
const RELIGHT_MS = 1400

interface GarlandLight extends Point, Light {
    glow: Sprite
    core: Sprite
}

let lights: GarlandLight[] = []

export function mountGarland(bulbs: Bulb[]) {
    for (const child of garland.removeChildren()) child.destroy({ children: true })
    const glows = garland.addChild(new Container())
    const cores = garland.addChild(new Container())
    lights = bulbs.map(({ x, y, color }, i) => ({
        x,
        y,
        phase: i * 2.4,
        out: -Infinity,
        back: 0,
        glow: addDot(glows, x, y, GLOW, color),
        core: addDot(cores, x, y, CORE, 0xffffff),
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
    for (const light of lights) {
        const level = quality.fx.props ? twinkle(time, light) : 0.7
        light.glow.alpha = level * 0.75
        light.core.alpha = level * 0.8
    }
}

function addDot(layer: Container, x: number, y: number, size: number, tint: ColorSource) {
    const dot = layer.addChild(new Sprite(FX.glow))
    dot.anchor.set(0.5)
    dot.position.set(x, y)
    dot.scale.set(size / FX.glow.width)
    dot.tint = tint
    dot.blendMode = 'add'
    return dot
}
