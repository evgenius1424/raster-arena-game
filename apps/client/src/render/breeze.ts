import type { Container, TextureSource } from 'pixi.js'
import { inFight, shownRigs, type Items } from './inFight'
import type { BreezeArt, LiveMap, Point, SolidGrid } from '../themes/types'
import { theme } from './app'
import { packAtlas, type Frame } from './atlas'
import { now } from './clock'
import { quality } from './quality'
import { corners, pen, Quads } from './quads'
import { addToScenery } from './scenery'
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
const FALL_MS_PER_PX = 42
const LANDED_MS = 480
const REACH = { grass: 0.42, ivy: 3.4, flame: 0.16, hem: 2.8 }
const LAG: Partial<Record<Kind, number>> = {
    blades: 170,
    ivy: 350,
    flame: 160,
    warmth: 160,
    rowan: 300,
    leaf: 480,
    berries: 710,
    reflection: 940,
}
const HEM_LAG = 810
const GOLD_EVERY_MS = 90000
const GOLD_MS = 4300
const GOLD = { plumage: 0.15, dome: 0.27, leaf: 0.36 }
const WORKS = new Set<Kind>(['rotor', 'guard', 'fire', 'ripple', 'smoke', 'reflection'])
const calm = matchMedia('(prefers-reduced-motion: reduce)')

type Kind = BreezeArt['kind']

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

interface Sprig extends Piece {
    reach: number
    root?: Sprig
    rest: Point
    landing: number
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
let garden: Sprig[] = []
let machines: Machine[] = []
let distant: Quads[] = []
let cloths: Cloth[] = []
const clock = { time: 0.5, elapsed: 0.5, blend: 0.5, blows: false }

export function mountBreeze(layer: Container, map: SolidGrid, live: LiveMap) {
    batch = null
    pieces = []
    garden = []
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
    mountParts(live, art, source, map)
    if (live.behindTiles) layer.addChildAt(batch, 0)
    // A dimming lamp redraws the tiles, so the garden comes after it and before the hanging props.
    else if (garden.length) layer.addChildAt(batch, live.lamps.length + 1)
    else layer.addChild(batch)
    clock.time = now()
}

function mountParts(live: LiveMap, art: BreezeArt[], source: TextureSource, map: SolidGrid) {
    let stem: Sprig | undefined
    const layers = new Map<number, Quads>()
    pieces = pieces.filter((piece, i) => {
        const { kind, depth, reach } = art[i]
        if (!WORKS.has(kind)) {
            if (reach === undefined) return true
            const part = createSprig(piece, reach, map, stem)
            if (kind === 'branch' || kind === 'bamboo') stem = part
            garden.push(part)
            return false
        }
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
    if (garden.length) drawGarden(items)
    if (pieces.length || cloths.length) drawPlants(items)
    batch.upload()
}

// Each stem comes before the clusters it carries.
function createSprig(piece: Piece, reach: number, map: SolidGrid, stem?: Sprig): Sprig {
    const { x, y, kind, height, wind } = piece
    const part: Sprig = { ...piece, reach, rest: { x, y }, middle: y, landing: 0 }
    if (kind === 'bamboo') {
        const col = Math.floor(x / map.tileW)
        const row = Math.floor((y - height / 2) / map.tileH)
        if (map.solid(col, row - 1)) part.exposure *= SHELTERED
        wind.travel += (x % map.tileW) * 5
    } else if (kind !== 'branch' && stem) {
        part.root = stem
        wind.travel = stem.wind.travel + 90 + Math.abs(reach) * 125
        wind.phase = stem.wind.phase + reach * 0.45
    }
    if (kind === 'petal') {
        part.landing = map.rows * map.tileH * reach
        const col = Math.floor(x / map.tileW)
        for (let row = Math.ceil(y / map.tileH); row * map.tileH < part.landing; row++) {
            if (map.solid(col, row)) part.landing = row * map.tileH
        }
    }
    return part
}

function drawGarden(items: Items) {
    pen.anchorX = pen.anchorY = 0.5
    for (let i = 0; i < garden.length; i++) {
        const part = garden[i]
        const { kind, wind, root = part, reach, width, height, x, y } = part
        settle(part, items)
        if (kind === 'petal') {
            drift(part)
            continue
        }
        gust(wind)
        const push =
            Math.min(1, wind.value * 1.24) * root.exposure * Math.min(root.quiet, part.quiet)
        pen.alpha = 1
        if (kind === 'branch') {
            part.lift = 2.75 * push
            bow(part)
        } else if (kind === 'bamboo') {
            part.lift = 3.05 * push
            corners[0] = x - width / 2 + part.lift
            corners[2] = corners[0] + width
            corners[4] = x + width / 2
            corners[6] = x - width / 2
            corners[1] = corners[3] = y - height / 2
            corners[5] = corners[7] = y + height / 2
            batch!.shape(part.frame, 0xffffff, false)
        } else {
            pen.width = width
            pen.height = height
            pen.rotation = 0
            pen.x = x
            pen.y = y
            if (kind === 'blossom') {
                pen.y += 2.85 * push * reach
                pen.rotation = push * 0.12
            } else {
                pen.x += root.lift * Math.abs(reach)
                pen.height *= 1 - 0.32 * push
                pen.y -= 0.96 * push
            }
            batch!.quad(part.frame, 0xffffff, false)
        }
    }
}

function bow({ x, y, width, height, reach, lift, frame }: Sprig) {
    // Reach is negative on branches that grow to the left.
    const dy = (lift * width) / reach
    corners[0] = corners[6] = x - width / 2
    corners[2] = corners[4] = x + width / 2
    corners[1] = y - height / 2 + (lift - dy) / 2
    corners[3] = y - height / 2 + (lift + dy) / 2
    corners[5] = corners[3] + height
    corners[7] = corners[1] + height
    batch!.shape(frame, 0xffffff, false)
}

function drift(part: Sprig) {
    const { root, rest, landing } = part
    if (!root || !clock.blows) {
        part.pressed = -Infinity
        return
    }
    const longest = (landing - rest.y) * FALL_MS_PER_PX + LANDED_MS
    if (root.wind.value > 0.72 && clock.time - part.pressed > Math.max(3000, longest)) {
        part.pressed = clock.time
        part.lift = root.lift
    }
    const age = clock.time - part.pressed
    const duration = (landing - rest.y - part.lift) * FALL_MS_PER_PX
    if (age > duration + LANDED_MS) return
    const t = Math.min(age, duration)
    part.x = rest.x + 4 * Math.sin(t * 0.004) * part.quiet * Math.min(1, (duration - t) / 400)
    part.middle = part.y = rest.y + part.lift + t / FALL_MS_PER_PX
    pen.x = part.x
    pen.y = part.y
    pen.width = part.width
    pen.height = part.height * (0.75 + 0.25 * Math.cos(t * 0.008))
    pen.rotation = Math.sin(t * 0.005)
    pen.alpha = 0.83 * part.quiet * (1 - (age - t) / LANDED_MS)
    batch!.quad(part.frame, 0xffffff, false)
}

function drawPlants(items: Items) {
    const time = clock.time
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
            batch!.shape(piece.gold!, 0xffffff, false)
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
        if (kind === 'reflection') {
            pen.x += 2.3 * quiet * Math.min(1, wind.value) * Math.sin(y * 1.6 + clock.time * 0.003)
        }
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
