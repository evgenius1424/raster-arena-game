import { Sprite, type Container } from 'pixi.js'
import type { LiveMap } from '../themes/types'
import { now } from './clock'
import { emit } from './fx'
import { quality } from './quality'
import { visualRandom } from './random'
import { artSprite } from './textures'

const BAKE_MS = 46000
const SERVE_MS = 700
const HOLD_MS = 620
const RISE_MS = 90
const COOL_MS = 1500
const SPARKS = 9
const calm = matchMedia('(prefers-reduced-motion: reduce)')

let ember: Sprite | null = null
let flames: Sprite[] = []
let pizzas: Sprite[] = []
let mouth = { x: 0, y: 0 }
let heat = 0
let target = 0
let until = 0
let last = 0

export function mountOven(tiles: Container, oven: LiveMap['oven']) {
    ember = null
    flames = []
    pizzas = []
    if (!oven) return
    mouth = { x: oven.x, y: oven.y }
    ember = artSprite(oven.ember)
    ember.blendMode = 'add'
    const back = artSprite(oven.flame)
    const front = new Sprite(back.texture)
    front.anchor.copyFrom(back.anchor)
    flames = [back, front]
    pizzas = oven.pizzas.map((art) => artSprite(art))
    for (const sprite of [ember, ...flames, ...pizzas]) {
        sprite.position.set(oven.x, oven.y)
        tiles.addChild(sprite)
    }
    heat = target = until = 0
    last = now()
    drawOven()
}

export function stokeOven(level: number) {
    if (!ember) return
    target = Math.min(1, Math.max(level, heat + 0.25))
    until = now() + HOLD_MS
    if (calm.matches || !quality.fx.props) return
    for (let i = 0; i < SPARKS * level; i++) spark()
}

export function drawOven() {
    if (!ember) return
    const time = now()
    const elapsed = Math.max(0, time - last)
    last = time
    if (time > until) target = 0
    heat += (target - heat) * (1 - Math.exp(-elapsed / (target > heat ? RISE_MS : COOL_MS)))
    const moves = quality.fx.props && !calm.matches
    ember.visible = heat > 0.01
    ember.alpha = heat * 0.7
    for (let i = 0; i < flames.length; i++) {
        const flame = flames[i]
        const side = i ? 1 : -1
        const lick = moves ? Math.sin(time * 0.0052 + i * 2.1) : 0
        const size = (i ? 0.44 : 0.58) + heat * (i ? 0.4 : 0.62)
        flame.scale.set(
            ((0.72 + heat * 0.2) * side) / density(flame),
            (size + lick * 0.045) / density(flame),
        )
        flame.skew.x = lick * 0.07 * side
        flame.x = mouth.x + side * -3.2
        flame.y = mouth.y - 3
    }
    bake(moves ? time % BAKE_MS : BAKE_MS * 0.45)
}

// The pizza darkens step by step, then the next one slides in.
function bake(age: number) {
    const step = Math.min(1.999, (age / (BAKE_MS * 0.92)) * 2)
    const serve = Math.min(1, age / SERVE_MS, (BAKE_MS - age) / SERVE_MS)
    for (let i = 0; i < pizzas.length; i++) {
        const pizza = pizzas[i]
        const under = Math.floor(step)
        pizza.visible = i === under || i === under + 1
        pizza.alpha = serve * (i === under ? 1 : step - under)
        pizza.y = mouth.y + 1.4 + (1 - serve) * 4
    }
}

function spark() {
    emit({
        x: mouth.x + (visualRandom() - 0.5) * 18,
        y: mouth.y - 10 - visualRandom() * 8,
        vx: (visualRandom() - 0.5) * 0.9,
        vy: -0.7 - visualRandom() * 1.1,
        size0: 3.2,
        size1: 0.6,
        color: 0xffa040,
        alpha: 0.95,
        life: 34 + visualRandom() * 26,
    })
}

function density({ texture }: Sprite) {
    return texture.height / 34
}
