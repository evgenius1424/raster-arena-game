import * as PIXI from 'pixi.js'
import { getView } from '../render/camera'
import { Quads } from '../render/quads'
import { createRig, drawRig, updateRig } from '../render/rig'
import { advanceLabTime } from './time'
import type { Player } from '../game/player'

const W = 360
const H = 96
const ZOOM = 4
const SPACING = 38
const GROUND = 52

interface Pose {
    label: string
    weapon: number
    aim: number
    vx?: number
    vy?: number
    air?: boolean
    crouch?: boolean
    left?: boolean
    skin?: string
    sweep?: boolean
    fire?: boolean
}

const POSES: Pose[] = [
    { label: 'idle', weapon: 4, aim: 0, fire: true },
    { label: 'walk', weapon: 1, aim: 0.1, vx: 1.4 },
    { label: 'run', weapon: 5, aim: 0, vx: 3 },
    { label: 'aim sweep', weapon: 6, aim: 0, sweep: true, skin: 'white' },
    { label: 'jump', weapon: 3, aim: -0.3, vy: -2, air: true, skin: 'r' },
    { label: 'fall', weapon: 2, aim: 0.4, vy: 2, air: true, skin: 'r' },
    { label: 'crouch', weapon: 8, aim: 0, crouch: true, skin: 'nuker' },
    { label: 'crouch walk', weapon: 7, aim: 0, crouch: true, vx: 1.2, skin: 'dk' },
    { label: 'run left', weapon: 0, aim: Math.PI - 0.3, vx: -3, left: true, skin: 'bn' },
]

let current: PIXI.Application | null = null

export async function mountCharacters(host: HTMLElement) {
    current?.destroy(true)
    getView().density = ZOOM * Math.ceil(devicePixelRatio || 1)
    const app = new PIXI.Application()
    await app.init({
        width: W * ZOOM,
        height: H * ZOOM,
        resolution: devicePixelRatio || 1,
        autoDensity: true,
        background: 0x131824,
        antialias: true,
        autoStart: false,
        preference: 'webgl',
    })
    current = app
    host.append(app.canvas)

    const world = new PIXI.Container()
    world.scale.set(ZOOM)
    app.stage.addChild(world)
    world.addChild(
        new PIXI.Graphics()
            .rect(0, GROUND + 24, W, 1)
            .fill(0x7f90ad)
            .rect(0, GROUND + 25, W, 30)
            .fill(0x252e40),
    )

    const layer = world.addChild(new Quads(POSES.length * 24))
    const actors = POSES.map((pose, i) => {
        const rig = createRig(pose.skin ?? 'b')
        const label = new PIXI.Text({
            text: pose.label,
            style: { fontFamily: 'monospace', fontSize: 24, fill: 0x8a97b0 },
        })
        label.scale.set(1 / ZOOM)
        label.anchor.set(0.5, 0)
        label.position.set(22 + i * SPACING, GROUND + 28)
        world.addChild(label)
        return { pose, rig, x: 22 + i * SPACING, cooldown: 0 }
    })

    const start = advanceLabTime(performance.now())
    let last = start
    const tick = () => {
        if (current !== app) return
        const now = advanceLabTime(performance.now())
        const t = (now - start) / 1000
        const ticks = (now - last) / 16
        last = now
        layer.clear()
        for (const a of actors) {
            const p = a.pose
            const aim = p.sweep ? Math.sin(t * 1.4) * 1.45 : p.aim
            if (p.fire && Math.floor(t * 2) !== Math.floor((t - ticks * 0.016) * 2)) a.cooldown = 20
            a.cooldown = Math.max(0, a.cooldown - ticks)
            const player = {
                x: a.x,
                y: GROUND,
                velocityX: p.vx ?? 0,
                velocityY: p.vy ?? 0,
                facingLeft: !!p.left,
                crouch: !!p.crouch,
                dead: false,
                currentWeapon: p.weapon,
                fireCooldown: a.cooldown,
                spawnProtection: 0,
                skin: p.skin ?? 'b',
                isOnGround: () => !p.air,
            } as unknown as Player
            updateRig(a.rig, player, {
                x: a.x + player.velocityX * t * 50,
                y: GROUND + (p.air ? -6 : 0),
                aimAngle: aim,
            })
            a.rig.pose.x = a.x
            drawRig(a.rig, layer)
        }
        layer.upload()
        app.renderer.render(app.stage)
        requestAnimationFrame(tick)
    }
    tick()
}
