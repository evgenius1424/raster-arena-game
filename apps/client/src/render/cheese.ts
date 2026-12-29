import type { Container } from 'pixi.js'
import type { CheeseStrand, LiveMap } from '../themes/types'
import { packAtlas, type Frame } from './atlas'
import { now } from './clock'
import { quality } from './quality'
import { corners, pen, Quads } from './quads'
import { visualRandom } from './random'

const ATLAS_WIDTH = 128
const SHORT = 0.3
const SMALL = 0.5
const STRETCH = 0.8
const RECOIL_MS = 90
const WOBBLE_MS = 52
const GRAVITY = 0.00042
const SPLAT_MS = 900
const SWAY_SPEED = 0.0011
const SWAY = 0.045
const calm = matchMedia('(prefers-reduced-motion: reduce)')

interface LiveStrand extends CheeseStrand {
    period: number
    offset: number
    fallMs: number
}

interface Size {
    width: number
    height: number
}

let batch: Quads | null = null
let drips: LiveStrand[] = []
let strand: Frame
let drop: Frame
let strandSize: Size = { width: 0, height: 0 }
let dropSize: Size = { width: 0, height: 0 }
const state = { length: 0.5, size: 0.5, slope: 0.5, x: 0.5, y: 0.5 }

export function mountCheese(layer: Container, art: LiveMap['cheese']) {
    batch = null
    drips = []
    if (!art?.spots.length) return
    const { source, frames } = packAtlas(
        { strand: art.strand.canvas, drop: art.drop.canvas },
        ATLAS_WIDTH,
    )
    strand = frames.strand
    drop = frames.drop
    strandSize = sizeOf(art.strand)
    dropSize = sizeOf(art.drop)
    drips = art.spots.map((spot) => ({
        ...spot,
        period: 5200 + visualRandom() * 7800,
        offset: visualRandom() * 13000,
        fallMs: Math.sqrt(spot.fall / GRAVITY),
    }))
    batch = new Quads(drips.length * 3)
    batch.setSource(source)
    batch.once('destroyed', () => source.destroy())
    layer.addChild(batch)
}

export function drawCheese() {
    if (!batch) return
    const time = now()
    const moves = quality.fx.props && !calm.matches
    batch.clear()
    for (let i = 0; i < drips.length; i++) {
        const drip = drips[i]
        const age = moves ? (time + drip.offset) % drip.period : drip.period * STRETCH * 0.7
        const release = drip.period * STRETCH
        state.slope = moves ? SWAY * Math.sin(time * SWAY_SPEED + drip.offset) : 0
        if (age < release) hang(age / release)
        else {
            recoil(age - release)
            fall(drip, age - release)
        }
        drawStrand(drip)
    }
    batch.upload()
}

// A strand creeps at first and runs away just before the drop lets go.
function hang(t: number) {
    const run = t * t * (0.35 + 0.65 * t * t)
    state.length = SHORT + (1 - SHORT) * run
    state.size = SMALL + (1 - SMALL) * Math.min(1, t * 1.3)
}

function recoil(age: number) {
    state.length =
        SHORT + (1 - SHORT) * 0.6 * Math.exp(-age / RECOIL_MS) * Math.cos(age / WOBBLE_MS)
    state.size = SMALL * Math.min(1, 0.5 + age / 700)
}

function fall({ x, y, length, fall, fallMs, scale }: LiveStrand, age: number) {
    const sinceLanding = age - fallMs + Math.sqrt(length / GRAVITY)
    pen.x = x + state.slope * length
    pen.anchorX = pen.anchorY = 0.5
    pen.rotation = 0
    if (sinceLanding < 0) {
        const speed = Math.min(1, age / 260)
        pen.y = y + length + GRAVITY * age * age
        if (pen.y > y + fall - 2) return
        pen.alpha = 1
        pen.width = dropSize.width * scale * (1 - 0.22 * speed)
        pen.height = dropSize.height * scale * (1 + 0.3 * speed)
    } else {
        const t = sinceLanding / SPLAT_MS
        if (t >= 1) return
        pen.y = y + fall - 0.8
        pen.alpha = 1 - t * t
        pen.width = dropSize.width * scale * (1.5 + 0.9 * Math.min(1, t * 6))
        pen.height = dropSize.height * scale * 0.34
    }
    batch!.quad(drop, 0xffffff, false)
}

function drawStrand({ x, y, length, scale }: LiveStrand) {
    const tall = length * state.length
    const thin = 1.12 - 0.36 * state.length
    const half = strandSize.width * scale * thin * 0.5
    const lean = state.slope * tall
    corners[0] = x - half
    corners[2] = x + half
    corners[4] = x + half + lean
    corners[6] = x - half + lean
    corners[1] = corners[3] = y - 1
    corners[5] = corners[7] = y + tall
    pen.alpha = 1
    batch!.shape(strand, 0xffffff, false)
    pen.x = x + lean
    pen.y = y + tall
    pen.anchorX = pen.anchorY = 0.5
    pen.rotation = 0
    pen.width = dropSize.width * scale * state.size
    pen.height = dropSize.height * scale * state.size
    batch!.quad(drop, 0xffffff, false)
}

function sizeOf({ canvas, density }: { canvas: HTMLCanvasElement; density: number }) {
    return { width: canvas.width / density, height: canvas.height / density }
}
