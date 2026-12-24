import { FRAMES, FX } from './fx'
import { corners, pen, type Quads } from './quads'
import type { Frame } from './atlas'
import type { Art, Point } from '../themes/types'

const RIM = { width: 7, height: 3.84 }

export interface Part extends Point {
    shown: boolean
    rotation: number
    stretch: number
    pivotX: number
    pivotY: number
    width: number
    height: number
    frame: Frame | null
}

export interface Pose extends Point {
    side: number
    turn: number
    drop: number
    alpha: number
    tint: number
}

export interface Rim extends Point {
    rotation: number
    alpha: number
    color: number
}

const matrix = { cos: 0.5, sin: 0.5, side: 0.5, x: 0.5, y: 0.5 }

export function createPart(): Part {
    return {
        x: 0.5,
        y: 0.5,
        shown: false,
        rotation: 0.5,
        stretch: 0.5,
        pivotX: 0.5,
        pivotY: 0.5,
        width: 0.5,
        height: 0.5,
        frame: null,
    }
}

export function createPose(): Pose {
    return { x: 0.5, y: 0.5, side: 1, turn: 0.5, drop: 0.5, alpha: 0.5, tint: 0xffffff }
}

export function createRim(): Rim {
    return { x: 0.5, y: 0.5, rotation: 0.5, alpha: 0.5, color: 0xffffff }
}

export function dressPart(part: Part, art: Art | undefined, frame: Frame | undefined) {
    part.shown = !!art && !!frame
    if (!art || !frame) return
    part.frame = frame
    part.stretch = 1
    part.pivotX = art.pivot.x
    part.pivotY = art.pivot.y
    part.width = art.canvas.width / art.density
    part.height = art.canvas.height / art.density
}

export function movePart(part: Point, x: number, y: number) {
    part.x = x
    part.y = y
}

export function usePose(pose: Pose) {
    matrix.cos = Math.cos(pose.turn)
    matrix.sin = Math.sin(pose.turn)
    matrix.side = pose.side
    matrix.x = pose.x
    matrix.y = pose.y + pose.drop
    pen.alpha = pose.alpha
}

export function drawPart(layer: Quads, part: Part, tint: number) {
    if (!part.shown) return
    const { width, stretch } = part
    const left = -part.pivotX
    const top = -part.pivotY * stretch
    outline(part, left, top, left + width, top + part.height * stretch)
    layer.shape(part.frame!, tint, false)
}

export function drawRim(layer: Quads, rim: Rim, pose: Pose) {
    if (rim.alpha <= 0) return
    layer.use(FX.falloff.source)
    outline(rim, -RIM.width / 2, 0, RIM.width / 2, RIM.height)
    pen.alpha = rim.alpha * pose.alpha
    layer.shape(FRAMES.falloff, multiply(rim.color, pose.tint), false)
    pen.alpha = pose.alpha
}

function outline(
    place: { x: number; y: number; rotation: number },
    left: number,
    top: number,
    right: number,
    bottom: number,
) {
    const cos = Math.cos(place.rotation)
    const sin = Math.sin(place.rotation)
    for (let i = 0; i < 4; i++) {
        const u = i === 1 || i === 2 ? right : left
        const v = i > 1 ? bottom : top
        const x = (place.x + u * cos - v * sin) * matrix.side
        const y = place.y + u * sin + v * cos
        corners[i * 2] = matrix.x + x * matrix.cos - y * matrix.sin
        corners[i * 2 + 1] = matrix.y + x * matrix.sin + y * matrix.cos
    }
}

function multiply(a: number, b: number) {
    if (b === 0xffffff) return a
    const red = ((a >> 16) * (b >> 16)) / 255
    const green = (((a >> 8) & 255) * ((b >> 8) & 255)) / 255
    const blue = ((a & 255) * (b & 255)) / 255
    return (red << 16) | (green << 8) | blue
}
