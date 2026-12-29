import type { Container, Sprite } from 'pixi.js'
import type { LiveMap } from '../themes/types'
import { now } from './clock'
import { artSprite } from './textures'

let flame: Sprite | undefined
let heat = 0
let target = 0
let until = 0
let last = 0
const still = matchMedia('(prefers-reduced-motion: reduce)')

export function mountOven(tiles: Container, oven: LiveMap['oven']) {
    flame = undefined
    if (!oven) return
    flame = artSprite(oven.art)
    flame.position.set(oven.x, oven.y)
    tiles.addChild(flame)
    heat = target = until = 0
    last = now()
    drawOven()
}

export function stokeOven(level: number) {
    if (!flame || still.matches) return
    const time = now()
    target = Math.min(1, Math.max(level, heat + 0.24))
    until = time + 470
}

export function drawOven() {
    if (!flame) return
    const time = now()
    const elapsed = Math.max(0, time - last)
    last = time
    if (time > until) target = 0
    heat += (target - heat) * (1 - Math.exp(-elapsed / (target > heat ? 95 : 430)))
    const breath = still.matches ? 0 : Math.sin(time * 0.0026) * 0.065
    flame.scale.y = flame.scale.x * (0.51 + breath + heat * 0.49)
    flame.alpha = 0.78 + 0.22 * heat
}
