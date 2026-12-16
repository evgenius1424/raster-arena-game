import * as PIXI from 'pixi.js'
import { createPixelPipeline } from '../render/pipeline'
import { createRig, updateRig } from '../render/rig'

const W = 340
const H = 150
const ZOOM = 4
const SPACING = 36
const GROUND = 100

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
    { label: 'run', weapon: 1, aim: 0.15, vx: 3 },
    { label: 'aim sweep', weapon: 5, aim: 0, sweep: true },
    { label: 'jump', weapon: 6, aim: -0.3, vy: -2, air: true, skin: 'r' },
    { label: 'fall', weapon: 3, aim: 0.4, vy: 2, air: true, skin: 'r' },
    { label: 'crouch', weapon: 8, aim: 0, crouch: true, skin: 'nuker' },
    { label: 'run left', weapon: 7, aim: Math.PI - 0.2, vx: -3, left: true, skin: 'bn' },
    { label: 'melee', weapon: 0, aim: 0.3, skin: 'white', fire: true },
    { label: 'scatter', weapon: 2, aim: -0.6, skin: 'dk' },
]

let current: PIXI.Application | null = null

export async function mountCharacters(host: HTMLElement) {
    current?.destroy(true)
    const app = new PIXI.Application()
    await app.init({
        width: W,
        height: H,
        resolution: 1,
        background: 0x131824,
        antialias: false,
        autoStart: false,
        preference: 'webgl',
    })
    current = app
    app.canvas.className = 'px'
    app.canvas.style.width = `${W * ZOOM}px`
    host.append(app.canvas)

    const worldRoot = new PIXI.Container()
    const world = new PIXI.Container()
    worldRoot.addChild(world)
    const floor = new PIXI.Graphics()
        .rect(0, GROUND + 24, W, 2)
        .fill(0x62728d)
        .rect(0, GROUND + 26, W, 30)
        .fill(0x283142)
    world.addChild(floor)
    const pipeline = createPixelPipeline(app.renderer as PIXI.Renderer, app.stage, worldRoot, {
        width: W,
        height: H,
    })

    const actors = POSES.map((pose, i) => {
        const rig = createRig(pose.skin ?? 'b')
        world.addChild(rig.root)
        const label = new PIXI.Text({
            text: pose.label,
            style: { fontFamily: 'monospace', fontSize: 7, fill: 0x8a97b0 },
        })
        label.anchor.set(0.5, 0)
        label.position.set(22 + i * SPACING, GROUND + 30)
        world.addChild(label)
        return { pose, rig, x: 22 + i * SPACING, cooldown: 0 }
    })

    const start = performance.now()
    const tick = () => {
        if (current !== app) return
        const t = (performance.now() - start) / 1000
        for (const a of actors) {
            const p = a.pose
            const aim = p.sweep ? Math.sin(t * 1.4) * 1.45 : p.aim
            if (p.fire && Math.floor(t * 2) !== Math.floor((t - 0.016) * 2)) a.cooldown = 20
            a.cooldown = Math.max(0, a.cooldown - 1)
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
            }
            updateRig(a.rig, player, { x: a.x, y: GROUND + (p.air ? -6 : 0), aimAngle: aim })
        }
        pipeline.render(world, 0, 0)
        app.renderer.render(app.stage)
        requestAnimationFrame(tick)
    }
    tick()
}
