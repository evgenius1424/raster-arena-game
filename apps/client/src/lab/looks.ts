import * as PIXI from 'pixi.js'
import { LOOK_COUNT, MULTIPLAYER_SKINS, SkinId } from '../core/outfits'
import { getView } from '../render/camera'
import { setClock } from '../render/clock'
import { Quads } from '../render/quads'
import { createRig, drawRig, updateRig } from '../render/rig'
import { labTime } from './time'
import type { Player } from '../game/player'

const ZOOM = 4
const CELL = { w: 64, h: 76, x: 32, y: 46 }
const POSES = [
    { label: 'stand' },
    { label: 'run', vx: 3 },
    { label: 'jump', vx: 2, vy: -2, air: true },
    { label: 'fall', vy: 3, air: true },
    { label: 'crouch', crouch: true },
]
const WEAPONS = [1, 4, 5]
const SETTLE_FRAMES = 60
const FRAME_MS = 1000 / 60
const LIMITS = { average: 0.15, worst: 0.12 }

type Pose = { vx?: number; vy?: number; air?: boolean; crouch?: boolean }

export async function lookSheet() {
    getView().density = ZOOM
    const renderer = await PIXI.autoDetectRenderer({
        width: CELL.w * ZOOM,
        height: CELL.h * ZOOM,
        backgroundAlpha: 0,
        antialias: true,
        preference: 'webgl',
    })
    const looks = Array.from({ length: LOOK_COUNT }, (_, look) => look)
    const sheet = [MULTIPLAYER_SKINS, [SkinId.RED]].map((skins) =>
        row(
            [POSES[0]!, POSES[1]!].flatMap((pose) =>
                looks.map((look) => draw(renderer, look, skins[look % skins.length]!, pose, 4)),
            ),
        ),
    )
    const table = differences(renderer, looks)
    renderer.destroy()
    setClock(labTime)
    return [...sheet, table]
}

function differences(renderer: PIXI.Renderer, looks: number[]) {
    const shapes = looks.map((look) =>
        POSES.flatMap((pose) =>
            WEAPONS.map((weapon) => outline(draw(renderer, look, SkinId.RED, pose, weapon))),
        ),
    )
    const table = document.createElement('table')
    table.className = 'looks'
    table.append(line(['looks', 'average', 'worst', 'worst pose'], 'th'))
    for (const a of looks) {
        for (const b of looks.slice(a + 1)) {
            const scores = shapes[a]!.map((shape, i) => difference(shape, shapes[b]![i]!))
            const average = scores.reduce((sum, v) => sum + v, 0) / scores.length
            const worst = Math.min(...scores)
            const at = POSES[Math.floor(scores.indexOf(worst) / WEAPONS.length)]!.label
            const tr = line([`${a} – ${b}`, percent(average), percent(worst), at], 'td')
            tr.classList.toggle('bad', average < LIMITS.average || worst < LIMITS.worst)
            table.append(tr)
        }
    }
    return table
}

function draw(renderer: PIXI.Renderer, look: number, skin: string, pose: Pose, weapon: number) {
    const rig = createRig(skin, look)
    const stage = new PIXI.Container()
    stage.scale.set(ZOOM)
    const layer = stage.addChild(new Quads(24))
    const player = {
        velocityX: pose.vx ?? 0,
        velocityY: pose.vy ?? 0,
        facingLeft: false,
        crouch: !!pose.crouch,
        dead: false,
        currentWeapon: weapon,
        fireCooldown: 0,
        spawnProtection: 0,
        isOnGround: () => !pose.air,
    } as unknown as Player
    let time = 1000
    setClock(() => time)
    for (let i = 0; i < SETTLE_FRAMES; i++) {
        time += FRAME_MS
        updateRig(rig, player, { x: 100 + i * player.velocityX, y: CELL.y, aimAngle: 0 })
    }
    rig.pose.x = CELL.x
    rig.pose.y = CELL.y
    drawRig(rig, layer)
    layer.upload()
    renderer.render(stage)
    const canvas = document.createElement('canvas')
    canvas.width = CELL.w * ZOOM
    canvas.height = CELL.h * ZOOM
    canvas.getContext('2d')!.drawImage(renderer.canvas as HTMLCanvasElement, 0, 0)
    layer.destroy()
    return canvas
}

function outline(canvas: HTMLCanvasElement) {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    return Uint8Array.from({ length: data.length / 4 }, (_, i) => (data[i * 4 + 3]! > 127 ? 1 : 0))
}

function difference(a: Uint8Array, b: Uint8Array) {
    let either = 0
    let apart = 0
    for (let i = 0; i < a.length; i++) {
        either += a[i]! | b[i]!
        apart += a[i]! ^ b[i]!
    }
    return apart / either
}

function row(canvases: HTMLCanvasElement[]) {
    const el = document.createElement('div')
    el.className = 'look-row'
    for (const canvas of canvases) canvas.style.width = `${canvas.width / 2}px`
    el.append(...canvases)
    return el
}

function line(cells: string[], tag: 'td' | 'th') {
    const tr = document.createElement('tr')
    for (const text of cells)
        tr.append(Object.assign(document.createElement(tag), { textContent: text }))
    return tr
}

function percent(value: number) {
    return `${(value * 100).toFixed(1)}%`
}
