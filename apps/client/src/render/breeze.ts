import type { Container, TextureSource } from 'pixi.js'
import { Projectiles } from '../game/projectiles'
import type { BreezeArt, LiveMap, Point, SolidGrid } from '../themes/types'
import { theme } from './app'
import { packAtlas, type Frame } from './atlas'
import { now } from './clock'
import { quality } from './quality'
import { corners, pen, Quads } from './quads'
import { addToScenery } from './scenery'
import { shownRigs } from './sprites'
import type { Pendulum } from './swing'

const ATLAS_WIDTH = 1024
const GUST_MS = 5200
const GUST_JITTER_MS = 1351
const BREATH = 0.18
const BREATH_SPEED = 0.0017
const CALM_MS = 110
const RECOVER_MS = 850
const NEAR_FIGHT = 0.5
const SHELTERED = 0.65
const LOWER_HALF = 0.8
const FOLD = 0.32
const REACH = { grass: 0.42, ivy: 3.4, flame: 0.16, hem: 2.8 }
const LAG: Partial<Record<Kind, number>> = {
    blades: 170,
    ivy: 350,
    flame: 160,
    warmth: 160,
    rowan: 300,
    leaf: 480,
    berries: 710,
}
const HEM_LAG = 810
const GOLD_EVERY_MS = 90000
const GOLD_MS = 4300
const GOLD = { plumage: 0.15, dome: 0.27, leaf: 0.36 }
const calm = matchMedia('(prefers-reduced-motion: reduce)')

type Kind = BreezeArt['kind']
type Items = readonly (Point & { active: boolean })[]

interface Wind {
    travel: number
    phase: number
    duration: number
    value: number
}

interface Place extends Point {
    middle: number
    quiet: number
}

interface Piece extends Place {
    kind: Kind
    gold?: Frame
    delay: number
    lift: number
    frame: Frame
    width: number
    height: number
    pin: number
    exposure: number
    pressed: number
    slope: number
    scale: number
    wind: Wind
}

interface Machine extends Piece {
    layer: Quads
    angle: number
    load: number
    fan?: Machine
}

interface Cloth extends Place {
    bend: number
    prop: LiveMap['props'][number] & Pendulum
    seam: number
    exposure: number
    wind: Wind
    upper: Frame
    lower: Frame
}

let batch: Quads | null = null
let pieces: Piece[] = []
let machines: Machine[] = []
let distant: Quads[] = []
let cloths: Cloth[] = []
const clock = { time: 0.5, elapsed: 0.5, blend: 0.5, blows: false }

export function mountBreeze(layer: Container, map: SolidGrid, live: LiveMap) {
    batch = null
    pieces = []
    machines = []
    distant = []
    cloths = []
    const banners = live.props.filter((prop) => prop.hem)
    const art = live.breeze ?? []
    if (!art.length && !banners.length) return
    const pictures: Record<string, HTMLCanvasElement> = {}
    art.forEach(({ canvas, gold }, i) => {
        pictures[i] = canvas
        if (gold) pictures[`gold${i}`] = gold
    })
    banners.forEach((prop, i) => (pictures[`cloth${i}`] = prop.art.canvas))
    const { source, frames } = packAtlas(pictures, ATLAS_WIDTH)
    pieces = art.map((piece, i) => createPiece(piece, frames[i], map, frames[`gold${i}`]))
    cloths = banners.map((prop, i) => createCloth(prop as Cloth['prop'], frames[`cloth${i}`], map))
    batch = new Quads(pieces.length + art.filter((p) => p.gold).length + cloths.length * 2)
    batch.setSource(source)
    batch.once('destroyed', () => source.destroy())
    if (live.behindTiles) layer.addChildAt(batch, 0)
    else layer.addChild(batch)
    mountWorks(live, art, source)
    clock.time = now()
}

function mountWorks(live: LiveMap, art: BreezeArt[], source: TextureSource) {
    const layers = new Map<number, Quads>()
    pieces = pieces.filter((piece, i) => {
        const { kind, depth } = art[i]
        if (
            kind !== 'rotor' &&
            kind !== 'guard' &&
            kind !== 'fire' &&
            kind !== 'ripple' &&
            kind !== 'smoke'
        )
            return true
        let layer = batch!
        if (live.scenery && depth) {
            if (!layers.has(depth)) {
                const group = new Quads(art.length)
                group.setSource(source)
                addToScenery(group, depth)
                layers.set(depth, group)
                distant.push(group)
            }
            layer = layers.get(depth)!
        }
        machines.push({ ...piece, layer, middle: piece.y, angle: 0, load: 0 })
        return false
    })
    for (const door of machines) {
        if (door.kind !== 'fire') continue
        let best = Infinity
        for (const fan of machines) {
            if (fan.kind !== 'rotor') continue
            const distance = Math.hypot(fan.x - door.x, fan.y - door.y)
            if (distance < best) {
                best = distance
                door.fan = fan
            }
        }
    }
}

export function drawBreeze(items: Items) {
    if (!batch) return
    const time = now()
    clock.blows = quality.fx.props && !calm.matches
    clock.elapsed = Math.max(0, time - clock.time)
    clock.blend = 1 - Math.exp(-clock.elapsed / CALM_MS)
    clock.time = time
    batch.clear()
    if (machines.length) drawWorks(items)
    if (pieces.length || cloths.length) drawPlants(items)
    batch.upload()
}

function drawPlants(items: Items) {
    const time = clock.time
    const plants = batch!
    // Each niche's warmth comes before its flames, which share its draft.
    let draft = 0
    for (let i = 0; i < pieces.length; i++) {
        const piece = pieces[i]
        const { kind, wind } = piece
        if (kind === 'sky') {
            pen.alpha = 1
            drawPiece(piece)
            continue
        }
        settle(piece, items)
        if (kind === 'dome') {
            pen.alpha = GOLD.dome * goldAt(piece) * piece.quiet
            if (pen.alpha > 0) drawPiece(piece)
            continue
        }
        if (kind !== 'flame') {
            gust(wind)
            draft = wind.value * piece.exposure
        }
        const push = draft * piece.quiet
        pen.alpha = kind === 'warmth' ? Math.abs(draft) * 0.03 : 1
        if (kind === 'plume' || kind === 'wing' || kind === 'breast') {
            plumage(piece)
            continue
        }
        if (kind === 'rowan' || kind === 'leaf' || kind === 'berries') {
            const reach = kind === 'berries' ? 1.65 : 2.55
            piece.slope = (reach * push) / piece.height
            piece.scale = kind === 'leaf' ? 1 - 0.09 * push : 1
        } else if (kind === 'ivy') piece.slope = (REACH.ivy * push) / piece.height
        else if (kind === 'flame') piece.slope = -REACH.flame * push
        else if (kind !== 'warmth') {
            if (clock.blows && steppedOn(piece)) piece.pressed = time
            const back = Math.min(1, (time - piece.pressed) / RECOVER_MS)
            const fold = clock.blows ? 1 - back * back * (3 - 2 * back) : 0
            piece.slope = -REACH.grass * push * (1 - fold)
            piece.scale = 1 - FOLD * fold
        }
        drawPiece(piece)
        if (kind === 'leaf' && push > 0) {
            pen.alpha = GOLD.leaf * push
            plants.shape(piece.gold!, 0xffffff, false)
        }
    }
    pen.alpha = 1
    for (let i = 0; i < cloths.length; i++) {
        const cloth = cloths[i]
        settle(cloth, items)
        gust(cloth.wind)
        cloth.bend = REACH.hem * cloth.wind.value * cloth.exposure * cloth.quiet
        drawCloth(cloth)
    }
}

// Integrate speed so a passing player slows a fan without reversing its blades.
function drawWorks(items: Items) {
    for (let i = 0; i < distant.length; i++) distant[i].clear()
    for (let i = 0; i < machines.length; i++) {
        const part = machines[i]
        if (part.kind === 'guard') continue
        // The large map moves the distant works with their scenery layer.
        settle(part, items, part.layer)
        gust(part.wind)
        if (part.fan || (part.kind !== 'rotor' && part.kind !== 'fire')) continue
        const phase = part.wind.phase
        const coast = Math.sin(clock.time * 0.00056 + phase)
        const rest = Math.max(0, Math.sin(clock.time * 0.000123 + phase) - 0.965) / 0.035
        part.load = clock.blows
            ? Math.max(0, 0.64 + 0.21 * coast + 0.15 * part.wind.value - rest)
            : 0
        part.angle +=
            clock.elapsed * 0.001 * (1.38 + 0.13 * Math.sin(phase)) * part.load * part.quiet
    }
    pen.anchorX = pen.anchorY = 0.5
    for (let i = 0; i < machines.length; i++) {
        const part = machines[i]
        const { kind, x, y, width, height, quiet, wind, layer } = part
        pen.alpha = 1
        pen.x = x
        pen.y = y
        pen.width = width
        pen.height = height
        pen.rotation = 0
        if (kind === 'rotor') pen.rotation = part.angle
        if (kind === 'fire') pen.alpha = 0.15 * Math.min(1, (part.fan ?? part).load) * quiet
        if (kind === 'ripple' && clock.blows) {
            pen.x +=
                quiet *
                (1.8 * Math.sin(clock.time * (0.0013 + 0.0004 * Math.sin(y)) + wind.phase) +
                    0.75 * wind.value)
        }
        if (kind === 'smoke') {
            part.slope = -0.22 - quiet * 0.26 * wind.value
            part.scale = 1 + quiet * 0.12 * wind.value
            drawPiece(part, layer)
        } else layer.quad(part.frame, 0xffffff, false)
    }
    for (let i = 0; i < distant.length; i++) distant[i].upload()
}

// The onset moves by up to 30 s, so one pass follows the last after 60 to 120 s.
function goldAt({ delay }: Piece) {
    if (!clock.blows) return 0
    const cycle = Math.floor(clock.time / GOLD_EVERY_MS)
    const t =
        (clock.time - cycle * GOLD_EVERY_MS - 4000 - ((cycle * 17371) % 30001) - delay) / GOLD_MS
    if (t <= 0 || t >= 1) return 0
    const swell = Math.sin(Math.PI * t)
    return swell * swell
}

function plumage(piece: Piece) {
    const { wind, delay, quiet } = piece
    if (piece.kind === 'plume') {
        const drift = clock.blows ? Math.sin(clock.time * 0.00155 - delay * 0.0018) : 0
        piece.lift = (1.95 * drift + 1.18 * wind.value) * quiet
    }
    drawPiece(piece)
    pen.alpha = GOLD.plumage * goldAt(piece) * quiet
    if (pen.alpha > 0) batch!.shape(piece.gold!, 0xffffff, false)
}

function createPiece(art: BreezeArt, frame: Frame, map: SolidGrid, gold?: Frame): Piece {
    const { kind, canvas, density, x, y, pin } = art
    const col = Math.floor(x / map.tileW)
    const row = Math.floor((y - 2) / map.tileH)
    const hangs = kind === 'rowan' || kind === 'leaf' || kind === 'berries'
    const grows = kind === 'grass' || kind === 'blades'
    const sheltered = grows && (map.solid(col - 1, row) || map.solid(col, row - 1))
    return {
        kind,
        x,
        y,
        middle: hangs ? y + canvas.height / density / 2 : gold || kind === 'dome' ? y : y - 14,
        gold,
        delay: art.delay ?? 0,
        lift: 0,
        pin,
        frame,
        width: canvas.width / density,
        height: canvas.height / density,
        exposure: (sheltered ? SHELTERED : 1) * exposureAt(y, map),
        pressed: -Infinity,
        quiet: 1,
        slope: 0,
        scale: 1,
        wind: createWind(
            x,
            y,
            (LAG[kind] ?? 0) + (art.delay ?? 0) * 0.25,
            kind === 'berries' ? 2700 : 2100,
        ),
    }
}

function createCloth(prop: Cloth['prop'], frame: Frame, map: SolidGrid): Cloth {
    const seam = prop.hem!
    const split = frame.top + ((frame.bottom - frame.top) * seam) / prop.length
    return {
        prop,
        x: prop.x,
        y: prop.y,
        middle: prop.y + 20,
        seam,
        bend: 0,
        exposure: exposureAt(prop.y, map),
        quiet: 1,
        wind: createWind(prop.x, prop.y, HEM_LAG, 2500),
        upper: { ...frame, bottom: split },
        lower: { ...frame, top: split },
    }
}

function exposureAt(y: number, { rows, tileH }: SolidGrid) {
    return y > (rows * tileH) / 2 ? LOWER_HALF : 1
}

function createWind(x: number, y: number, lag: number, duration: number): Wind {
    return {
        travel: lag + x * 1.35 + y * 0.23,
        phase: x * 0.17 + y * 0.09 + lag * 0.01,
        duration,
        value: 0,
    }
}

function settle(place: Place, items: Items, offset?: Point) {
    const target = inFight(place, items, offset) ? NEAR_FIGHT : 1
    place.quiet += (target - place.quiet) * clock.blend
}

function gust(wind: Wind) {
    wind.value = 0
    if (!clock.blows) return
    const at = clock.time - wind.travel
    const cycle = Math.floor(at / GUST_MS)
    const delay = Math.abs((cycle * 733) % GUST_JITTER_MS)
    const t = (at - cycle * GUST_MS - delay) / wind.duration
    wind.value = BREATH * Math.sin(clock.time * BREATH_SPEED + wind.phase)
    if (t <= 0 || t >= 1) return
    const swell = Math.sin(Math.PI * t)
    wind.value += swell * swell * (0.8 + 0.2 * Math.sin(wind.phase + t * 9))
}

function steppedOn({ x, y, width }: Piece) {
    const { hipY, thigh, shin } = theme.sizes
    const reach = width / 2
    for (let i = 0; i < shownRigs.length; i++) {
        const { pose, motion, last: seen } = shownRigs[i]
        if (seen?.dead || !motion.grounded) continue
        if (Math.abs(y - pose.y - hipY - thigh - shin - 0.8) > 1.5) continue
        const dx = (x - pose.x) * pose.side
        const { front, back } = motion
        if (front.y < 0.6 && Math.abs(dx - front.x) < reach) return true
        if (back.y < 0.6 && Math.abs(dx - back.x) < reach) return true
    }
    return false
}

function drawPiece({ frame, x, y, width, height, pin, slope, scale, lift }: Piece, layer = batch!) {
    corners[0] = x - width / 2 - pin * slope
    corners[2] = corners[0] + width
    corners[4] = x + width / 2 + (height - pin) * slope
    corners[6] = corners[4] - width
    corners[1] = corners[3] = y - pin * scale
    corners[5] = corners[7] = y + (height - pin) * scale
    // The shafts run left from the breast. Pin their shared root at x + 40.
    if (lift) {
        corners[1] += lift
        corners[7] += lift
        corners[3] -= (lift * (width - 80)) / (width + 80)
        corners[5] -= (lift * (width - 80)) / (width + 80)
    }
    layer.shape(frame, 0xffffff, false)
}

function drawCloth({ prop, seam, bend, upper, lower }: Cloth) {
    const cos = Math.cos(prop.angle)
    const sin = Math.sin(prop.angle)
    const half = prop.art.pivot.x
    const drop = prop.length - seam
    corners[0] = prop.x - half * cos
    corners[1] = prop.y - half * sin
    corners[2] = prop.x + half * cos
    corners[3] = prop.y + half * sin
    corners[4] = corners[2] - seam * sin
    corners[5] = corners[3] + seam * cos
    corners[6] = corners[0] - seam * sin
    corners[7] = corners[1] + seam * cos
    batch!.shape(upper, 0xffffff, false)
    corners[0] = corners[6]
    corners[1] = corners[7]
    corners[2] = corners[4]
    corners[3] = corners[5]
    const dx = bend * cos - drop * sin
    const dy = bend * sin + drop * cos
    corners[4] += dx
    corners[5] += dy
    corners[6] += dx
    corners[7] += dy
    batch!.shape(lower, 0xffffff, false)
}

function inFight({ x, y, middle }: Place, items: Items, offset?: Point) {
    if (offset) {
        x += offset.x
        y += offset.y
        middle += offset.y
    }
    for (let i = 0; i < shownRigs.length; i++) {
        const { pose, last: seen } = shownRigs[i]
        if (!seen?.dead && Math.abs(pose.x - x) < 36 && Math.abs(pose.y - middle) < 45) return true
    }
    const shots = Projectiles.getAll()
    for (let i = 0; i < shots.length; i++)
        if (Math.abs(shots[i].x - x) < 35 && Math.abs(shots[i].y - y) < 40) return true
    for (let i = 0; i < items.length; i++)
        if (items[i].active && Math.abs(items[i].x - x) < 28 && Math.abs(items[i].y - y) < 36)
            return true
    return false
}
