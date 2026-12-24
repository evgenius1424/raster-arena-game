import type { Player } from '../game/player'
import type { CharacterSizes, Point } from '../themes/types'

export const RECOIL = [
    // Kick, shoulder rotation, absorption, elbow, wrist, recovery (frames).
    profile(1.6, 0.05, 0.6, 0.4, 0.2, 4), // gauntlet
    profile(1.9, 0.035, 0.55, 0.35, 0.18, 3), // machine
    profile(4.8, 0.14, 1.65, 1.2, 0.5, 9), // shotgun
    profile(3.6, 0.1, 1.2, 0.8, 0.35, 7), // grenade
    profile(4.5, 0.12, 1.5, 1, 0.45, 8), // rocket
    profile(3.9, 0.07, 1.35, 0.7, 0.3, 6), // rail
    profile(2.2, 0.045, 0.7, 0.4, 0.22, 4), // plasma
    profile(1.1, 0.02, 0.3, 0.2, 0.1, 3), // shaft
    profile(5.2, 0.15, 1.8, 1.4, 0.55, 11), // BFG
]

export type Motion = ReturnType<typeof createMotion>
export type Mover = Partial<Pick<Player, 'velocityX' | 'velocityY' | 'crouch'>>

interface Spring {
    x: number
    v: number
}

const TRAIL_FORWARD = -0.12
const hits = new WeakMap<Player, number>()
const weapons = new WeakMap<Player, number | undefined>()
export function hitWeapon(player: Player) {
    const weapon = weapons.get(player)
    weapons.delete(player)
    return weapon
}

export function noteHit(victim: Player, attacker: Player | null | undefined) {
    weapons.set(victim, attacker?.currentWeapon)
    if (attacker && victim !== attacker) hits.set(victim, Math.sign(victim.x - attacker.x))
}

export function hitDirection(player: Player, lastVx: number) {
    const fromSource = hits.get(player)
    if (fromSource !== undefined) hits.delete(player)
    return fromSource || Math.sign((player.velocityX ?? 0) - lastVx)
}

export function flinch(damage: number, direction: number, age: number) {
    return direction * (damage >= 25 ? 0.19 : 0.085) * Math.exp(-age / 70)
}

export function createMotion() {
    return {
        hips: spring(),
        torso: spring(),
        head: spring(),
        arms: spring(),
        gear: spring(),
        trail: spring(),
        trailTip: spring(),
        crouch: spring(),
        gait: spring(),
        stop: spring(),
        grip: spring(),
        front: { x: 3.5, y: 0 },
        back: { x: -3.5, y: 0 },
        x: NaN,
        y: NaN,
        direction: 0,
        facing: 1,
        grounded: false,
        crouched: false,
        supportFront: false,
        fired: false,
        vx: 0,
        vy: 0,
        phase: 0,
        walk: 0,
        impact: 0,
        stance: 0,
        weapon: -1,
        cooldown: 0,
        kick: 0,
        elapsed: 0,
        plant: false,
        landing: false,
        hipX: 0,
        hipY: 0,
        lean: 0,
        headX: 0,
        headTurn: 0,
        armX: 0,
        sway: 0,
        trailSway: 0,
        tipSway: 0,
        recoil: 0,
        elbow: 0,
        wrist: 0,
        cos: 0,
        sin: 0,
        rotation: 0,
        cut: 0,
        tipX: 0,
        tipY: 0,
        aimX: 0,
        aimY: 0,
        start: 0,
        anchor: 0,
        from: 0,
        height: 0,
        stride: 0,
        length: 0,
    }
}

export function updateMotion(
    m: Motion,
    p: Mover,
    pos: Point,
    s: CharacterSizes,
    facing: number,
    grounded: boolean,
    distance: number,
    dt: number,
    now: number,
    reset = false,
) {
    const vx = p.velocityX ?? 0,
        vy = p.velocityY ?? 0
    const dx = pos.x - m.x
    // Landing or hitting a wall zeroes the velocity before this frame's travel is drawn.
    const maxVx = Math.max(Math.abs(vx), Math.abs(m.vx))
    const maxVy = Math.max(Math.abs(vy), Math.abs(m.vy))
    const snap =
        reset ||
        !Number.isFinite(dx) ||
        Math.abs(dx) > Math.max(5, maxVx * dt + 3) ||
        (m.direction === Math.sign(vx) && dx * m.direction < -2) ||
        Math.abs(pos.y - m.y) > maxVy * dt + 6
    const moving = grounded && Math.abs(vx) > 0.05
    const turn = m.facing !== facing
    if (snap) {
        m.direction = m.phase = 0
        m.impact = m.kick = m.elapsed = 0
        m.weapon = -1
        for (const v of channels) m[v].x = m[v].v = 0
        m.front.x = 3.5
        m.back.x = -3.5
        m.front.y = m.back.y = 0
    } else if (turn) {
        m.front.x *= -1
        m.back.x *= -1
    }
    m.landing = !snap && grounded && !m.grounded && m.vy > 0
    m.plant = false
    if (m.landing) m.impact = Math.min(3, m.vy * 0.5)
    else m.impact = m.impact < 0.001 ? 0 : m.impact * Math.exp(-0.24 * dt)
    if (!moving && m.direction && grounded) m.stop.v = 0.95
    const weight = Math.max(-1, Math.min(1, vx / 3.5))
    m.crouched = !!p.crouch
    const stance = (m.stance = step(m.crouch, Number(m.crouched), 0.55, dt))
    m.walk = step(m.gait, moving ? 1 : 0, 0.52, dt)
    const hip = step(m.hips, weight, 0.72, dt) * facing
    const torso = step(m.torso, weight, 0.45, dt) * facing
    const head = step(m.head, weight, 0.36, dt) * facing
    const arms = step(m.arms, weight, 0.27, dt) * facing
    m.sway = step(m.gear, weight * 0.32 + vy * 0.045, 0.24, dt) * facing
    const lift = Math.max(-0.3, Math.min(1.1, vy * 0.16))
    m.trailSway = trail(m.trail, weight * 0.75 + lift * facing, 0.2, dt, facing)
    m.tipSway = trail(m.trailTip, m.trail.x * 1.35, 0.17, dt, facing)
    const breath =
        moving || !grounded
            ? 0
            : (1 - m.walk) * (0.34 * Math.sin(now * 0.0034) + 0.11 * Math.sin(now * 0.0051))
    m.hipX = hip * 1.35
    m.hipY =
        s.hipY +
        (12.5 - s.hipY) * stance +
        (1 - stance) * (m.walk + breath) +
        m.impact +
        step(m.stop, 0, 0.4, dt)
    m.lean = (0.21 * torso - (grounded ? 0 : 0.06)) * (1 - stance) + 0.5 * stance
    m.headX = (head - torso) * 2
    m.headTurn = 0.08 * head + 0.2 * stance
    m.armX = (arms - torso) * 3
    if (!grounded) {
        m.elapsed = m.grounded ? 0 : m.elapsed + dt
        const tuck = Math.min(1, m.elapsed / 6)
        const fall = Math.min(1, Math.max(0, 0.5 + vy / 7))
        const reach = Math.min(1, Math.max(0, vy / 4)) * Math.max(0, 1 - distance / 64)
        m.front.x = 4 + tuck * 2 + reach * 2
        m.back.x = -5 - tuck * 2 + reach * 3
        m.front.y = (1 + tuck * (8 - 4 * fall)) * (1 - reach)
        m.back.y = tuck * (4 - 2 * fall) * (1 - reach)
        m.direction = 0
    } else if (moving) {
        const direction = Math.sign(vx)
        const travel = snap || !m.grounded ? 0 : Math.max(0, dx * direction)
        if (direction !== m.direction || turn) {
            m.direction = direction
            m.supportFront =
                m.front.y === m.back.y
                    ? m.front.x > m.back.x === direction * facing > 0
                    : m.front.y < m.back.y
            beginStep(m, pos.x - direction * travel, s, facing)
        }
        advance(m, pos.x, s, facing)
    } else {
        m.direction = 0
        const relax = Math.exp(-0.38 * dt)
        const rest = 3.5 + 3 * stance
        m.front.x = rest + (m.front.x - rest) * relax
        m.back.x = -rest + (m.back.x + rest) * relax
        m.front.y *= relax
        m.back.y *= relax
    }
    m.x = pos.x
    m.y = pos.y
    m.vx = vx
    m.vy = vy
    m.grounded = grounded
    m.facing = facing
}

export function updateWeapon(m: Motion, id: number, cooldown: number, dt: number) {
    const spec = RECOIL[id] ?? RECOIL[1]
    if (m.weapon !== id) {
        m.grip.x = m.weapon < 0 ? 0 : 1
        m.grip.v = m.kick = 0
        m.weapon = id
    } else step(m.grip, 0, 0.64, dt)
    m.fired = cooldown > m.cooldown + 1
    m.cooldown = cooldown
    m.kick = m.fired ? 1 : m.kick < 0.00001 ? 0 : m.kick * Math.exp((-3 * dt) / spec.recovery)
    m.recoil = spec.kick * m.kick
    m.lean -= spec.rotation * m.kick
    m.armX -= spec.absorption * m.kick
    m.elbow = spec.elbow * m.kick
    m.wrist = spec.wrist * m.kick
}

export function muzzle(
    m: Motion,
    pos: Point,
    grip: Point,
    angle: number,
    barrel: number,
    room: number,
) {
    const x = (m.cos = Math.cos(angle)),
        y = (m.sin = Math.sin(angle))
    const reach = barrel - m.recoil
    m.cut = Math.max(0, Math.min(reach - room, Math.max(0, reach - 8)))
    m.rotation = angle
    m.tipX = grip.x + x * reach
    m.tipY = grip.y + y * reach
    m.aimX = pos.x + (grip.x + x * barrel) * m.facing
    m.aimY = pos.y + grip.y + y * barrel
}

const channels = [
    'hips',
    'torso',
    'head',
    'arms',
    'gear',
    'trail',
    'trailTip',
    'crouch',
    'gait',
    'stop',
    'grip',
] as const

function profile(
    kick: number,
    rotation: number,
    absorption: number,
    elbow: number,
    wrist: number,
    recovery: number,
) {
    return { kick, rotation, absorption, elbow, wrist, recovery }
}

function spring(): Spring {
    return { x: 0, v: 0 }
}

function trail(s: Spring, target: number, w: number, dt: number, facing: number) {
    return Math.max(TRAIL_FORWARD, step(s, target, w, dt) * facing)
}

function step(s: Spring, target: number, w: number, dt: number) {
    const delta = s.x - target
    if (Math.abs(delta) < 1e-6 && Math.abs(s.v) < 1e-6) {
        s.v = 0
        return (s.x = target)
    }
    const j = (s.v + w * delta) * dt
    const decay = Math.exp(-w * dt)
    s.v = (s.v - w * j) * decay
    return (s.x = target + (delta + j) * decay)
}

function beginStep(m: Motion, x: number, s: CharacterSizes, facing: number) {
    const foot = m.supportFront ? m.front : m.back
    const free = m.supportFront ? m.back : m.front
    m.start = x
    m.anchor = x + foot.x * facing
    m.from = free.x
    m.height = free.y
    m.stride = s.stride * (m.crouched ? 0.55 : 1)
    m.length = Math.max(3, m.stride + foot.x * facing * m.direction)
}

function advance(m: Motion, x: number, s: CharacterSizes, facing: number) {
    const dir = m.direction * facing
    let d = (x - m.start) * m.direction
    while (d >= m.length) {
        const next = m.start + m.direction * m.length
        m.front.x = (m.supportFront ? -1 : 1) * dir * m.stride
        m.back.x = -m.front.x
        m.front.y = m.back.y = 0
        m.supportFront = !m.supportFront
        beginStep(m, next, s, facing)
        d = (x - next) * m.direction
        m.plant = true
    }
    const foot = m.supportFront ? m.front : m.back
    const free = m.supportFront ? m.back : m.front
    const t = Math.max(0, d / m.length)
    const k = t * t * (3 - 2 * t)
    foot.x = (m.anchor - x) * facing
    foot.y = 0
    free.x = m.from + (dir * m.stride - m.from) * k
    free.y = m.height * (1 - k) + s.stepLift * (1 - 0.5 * m.stance) * Math.sin(Math.PI * t)
    m.phase = (m.supportFront ? 0 : 0.5) + 0.5 * t
}
