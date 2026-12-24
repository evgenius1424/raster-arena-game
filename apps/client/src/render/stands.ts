import { Container, Sprite, type Texture } from 'pixi.js'
import { Match, type Phase } from '../game/match'
import { isUrgent } from '../game/scoreFace'
import { theme } from './app'
import { getView } from './camera'
import { now } from './clock'
import { FX, burst, rand } from './fx'
import { quality } from './quality'
import { visualRandom } from './random'
import { artSprite, canvasTexture } from './textures'
import type { SolidGrid, Stands } from '../themes/types'
import type { PlaceInScene } from './scenery'

const FLASHES = 24
const FLASH_MS = 150
const FLASH_SIZE = 17
const FLASH_COLOR = 0xe4eeff
const RISE_MS = 160
const HOP_MS = 330
const HOP = 0.75
const CONFETTI = 170
const EDGE = 60
const calm = matchMedia('(prefers-reduced-motion: reduce)')

interface Fan {
    sprite: Sprite
    y: number
    start: number
    end: number
}

interface Flash {
    sprite: Sprite
    start: number
}

interface Stand {
    textures: Texture[]
    seats: Stands['seats']
    fans: Fan[]
    flashes: Flash[]
    cursor: number
    hop?: number
    reach: number
}

let stands: Stand[] = []
let phase: Phase | '' = ''
let nextFlash = 0
let nextHop = 0
let size = { width: 0, height: 0 }

export function mountStands(list: Stands[], map: SolidGrid, place: PlaceInScene) {
    for (const { textures } of stands) for (const texture of textures) texture.destroy(true)
    size = { width: map.cols * map.tileW, height: map.rows * map.tileH }
    stands = list.map((stand) => createStand(stand, place))
    phase = Match.state.phase
    nextFlash = nextHop = now()
}

export function cheer(level: number) {
    if (!lively()) return
    const time = now()
    for (const stand of stands) {
        for (const fan of stand.fans)
            if (visualRandom() < level * 0.7) stir(fan, time, 350, rand(700, 1500))
        for (let i = 0; i < level * 7; i++) flash(stand, time + rand(0, 800))
    }
}

export function drawStands() {
    if (!stands.length) return
    const time = now()
    const match = Match.state
    const won = match.phase === 'ended' && (phase === 'live' || phase === 'overtime')
    phase = match.phase
    if (lively()) {
        if (won && !match.winner?.draw) celebrate(time)
        else keepWatching(time, isUrgent(match))
    }
    for (let i = 0; i < stands.length; i++) {
        const { fans, flashes, reach, hop } = stands[i]
        for (let j = 0; j < fans.length; j++) drawFan(fans[j], time, reach, !!hop)
        for (let j = 0; j < flashes.length; j++) drawFlash(flashes[j], time)
    }
}

function lively() {
    return quality.fx.props && !calm.matches
}

function keepWatching(time: number, urgent: boolean) {
    if (time >= nextFlash) {
        flash(anyOf(stands), time)
        nextFlash = time + (urgent ? rand(90, 260) : rand(900, 3200))
    }
    if (time >= nextHop) {
        stir(anyOf(anyOf(stands)?.fans ?? []), time, 0, rand(500, 1200))
        nextHop = time + (urgent ? rand(20, 80) : rand(700, 2200))
    }
}

function celebrate(time: number) {
    for (const stand of stands) {
        for (const fan of stand.fans) stir(fan, time, 500, rand(2500, 4500))
        for (let i = 0; i < FLASHES; i++) flash(stand, time + rand(0, 3200))
    }
    throwConfetti()
}

function throwConfetti() {
    const { offsetX, offsetY, scale } = getView()
    const left = Math.max(EDGE, -offsetX / scale)
    const right = Math.min(size.width - EDGE, (innerWidth - offsetX) / scale)
    const top = Math.max(0, -offsetY / scale)
    const colors = theme.fx.scraps ?? [0xffffff]
    burst(CONFETTI, (i) => ({
        low: true,
        x: rand(left, right),
        y: top + rand(8, 90),
        vx: rand(-0.35, 0.35),
        vy: rand(0.2, 1),
        gravity: 0.022,
        drag: 0.982,
        tex: 'paper',
        layer: 'smoke',
        size0: rand(4, 6.5),
        size1: 4,
        color: colors[i % colors.length],
        spin: rand(-0.16, 0.16),
        delay: rand(0, 70),
        life: rand(170, 280),
    }))
}

function createStand({ depth, fans: art, seats, hop }: Stands, place: PlaceInScene): Stand {
    const layer = new Container()
    const textures = art.map(({ canvas }) => canvasTexture(canvas))
    const fans = seats.map(({ x, y, look, scale, tint }) => {
        const sprite = layer.addChild(artSprite(art[look], textures[look]))
        sprite.position.set(x, y)
        sprite.scale.set(scale / art[look].density)
        sprite.tint = tint
        sprite.visible = !!hop
        return { sprite, y, start: 0, end: 0 }
    })
    const flashes = Array.from({ length: hop ? 0 : FLASHES }, () => {
        const sprite = layer.addChild(new Sprite(FX.glow))
        sprite.anchor.set(0.5)
        sprite.tint = FLASH_COLOR
        sprite.blendMode = 'add'
        sprite.visible = false
        return { sprite, start: -Infinity }
    })
    place(layer, depth)
    return {
        textures,
        seats,
        fans,
        flashes,
        cursor: 0,
        hop,
        reach: hop ?? art[0].pivot.y * HOP * 0.5,
    }
}

function stir(fan: Fan | undefined, time: number, delay: number, duration: number) {
    if (!fan || fan.end > time) return
    fan.start = time + visualRandom() * delay
    fan.end = fan.start + duration
}

function flash(stand: Stand | undefined, start: number) {
    if (!stand || stand.hop) return
    const seat = anyOf(stand.seats)
    if (!seat) return
    const light = stand.flashes[stand.cursor++ % FLASHES]
    light.start = start
    light.sprite.position.set(seat.x, seat.y)
}

function drawFan({ sprite, y, start, end }: Fan, time: number, reach: number, stays: boolean) {
    const active = time >= start && time < end
    sprite.visible = active || stays
    if (stays) sprite.y = y
    if (!active) return
    if (!stays) sprite.alpha = Math.min(1, (time - start) / RISE_MS, (end - time) / RISE_MS)
    sprite.y = y - Math.abs(Math.sin(((time - start) / HOP_MS) * Math.PI)) * reach
}

function drawFlash({ sprite, start }: Flash, time: number) {
    const age = (time - start) / FLASH_MS
    sprite.visible = age >= 0 && age < 1
    if (!sprite.visible) return
    sprite.alpha = 0.85 * (1 - age)
    sprite.scale.set((FLASH_SIZE * (0.7 + 0.3 * age)) / FX.glow.width)
}

function anyOf<T>(list: T[]): T | undefined {
    return list[Math.floor(visualRandom() * list.length)]
}
