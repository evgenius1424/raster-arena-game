import { noteHit } from '../render/motion'
import { Graphics } from 'pixi.js'
import { theme, world } from '../render/app'
import { materials, materialAt } from '../themes/materials'
import { WeaponId } from '../core/weaponId'
import { createRandom, type Rng } from '../core/random'
import { Map } from '../game/map'
import { PhysicsConstants } from '../game/physics'
import type { Player } from '../game/player'
import { Projectiles, type Projectile } from '../game/projectiles'
import type { Sim } from '../game/sim'
import { Render } from '../render'
import type { SimEvents } from '../app/simEvents'
import type { Bot } from '../bot/bot'
import type { Remote } from '../render/sprites'
import type { Point, ProjectileKind } from '../themes/types'
import type { HeapSize } from './probe'

const FILL_KINDS: ProjectileKind[] = ['rocket', 'plasma', 'grenade', 'bfg']
const LAUNCHERS: number[] = [WeaponId.ROCKET, WeaponId.PLASMA, WeaponId.GRENADE, WeaponId.BFG]
const LIVE_PROJECTILES = 48
const SPAWNS_PER_TICK = 6
const EXPLOSION_TICKS = 25
const EXPLOSIONS_AT_ONCE = 6
const CHURN_FRAMES = 30
const CHURN_CHANGES = 20
// All three marks land on the same map.
const HEAP_MARKS: Record<number, HeapMark> = {
    0: 'afterFirstMapChange',
    2: 'afterBothMaps',
    20: 'after20MoreMapChanges',
}
const CHURN_MAPS = ['spire', 'crucible']

export type HeapMark = 'afterFirstMapChange' | 'afterBothMaps' | 'after20MoreMapChanges'

export interface Scenario {
    label: string
    frames: number
    actors?: number
    bots?: number
    tick?(ctx: BenchScene): void
    pose?(ctx: BenchScene, frame: number): void
    beforeFrame?(ctx: BenchScene, frame: number): Promise<boolean>
}

export interface BenchScene {
    seed: number
    sim: Sim
    scenario: Scenario
    memo: Memo
    players: Player[]
    remotes: Remote[]
    autopilot: Bot | null
    events: SimEvents
    mapStartedAt: number
    mapReadyMs: number[]
    heapMarks: Partial<Record<HeapMark, HeapSize | null>>
    loadMap(name: string): Promise<void>
    markHeap(name: HeapMark): Promise<unknown>
}

interface Memo {
    frame?: number
    tick?: number
    right?: boolean
    spire?: boolean
    overlay?: boolean
    walkers?: Walker[]
    random?: Rng
    shots?: Set<Projectile>
    shot?: Projectile
    trails?: Projectile[]
    targets?: Point[]
    guide?: Graphics
    params?: URLSearchParams
}

interface Walker {
    random: Rng
    until: number
    dir: number
    jump: boolean
    crouch: boolean
}

export const SCENARIOS: Record<string, Scenario> = {
    impacts: { label: 'Impacts · all weapons', frames: 540, actors: 1, pose: combatScene },
    splash: { label: 'Explosion · splash radius', frames: 540, actors: 1, pose: combatScene },
    trails: { label: 'Projectile trails', frames: 540, actors: 1, pose: combatScene },
    dust: { label: 'Start, stop and land', frames: 540, actors: 1, pose: combatScene },
    shotgun: { label: 'Shotgun beside wall', frames: 540, actors: 1, pose: lighting },
    machine: { label: 'Machine gun burst', frames: 540, actors: 1, pose: lighting },
    plasma: { label: 'Plasma corridor', frames: 540, actors: 1, pose: lighting },
    rocket: { label: 'Rocket flight', frames: 540, actors: 1, pose: lighting },
    ceiling: { label: 'Blast under ceiling', frames: 540, actors: 1, pose: lighting },
    wall: { label: 'Blast beside thin wall', frames: 540, actors: 1, pose: lighting },
    death: { label: 'Ragdoll', frames: 540, actors: 5, pose: death },
    reactions: { label: 'Hit and fall', frames: 540, actors: 1, pose: motion },
    idle: { label: 'Idle breathing', frames: 540, actors: 1, pose: motion },
    walk: { label: 'Walk', frames: 540, actors: 1, pose: motion },
    run: { label: 'Run and fire', frames: 540, actors: 1, pose: motion },
    backpedal: { label: 'Backpedal', frames: 540, actors: 1, pose: motion },
    reverse: { label: 'Abrupt reversal', frames: 540, actors: 1, pose: motion },
    jump: { label: 'Jump and land', frames: 540, actors: 1, pose: motion },
    crouch: { label: 'Crouch walk', frames: 540, actors: 1, pose: motion },
    switch: { label: 'Weapon switch', frames: 540, actors: 1, pose: motion },
    recoil: { label: 'Recoil · all weapons', frames: 540, actors: 1, pose: motion },
    empty: { label: 'Empty arena', frames: 600, actors: 1 },
    shadows: { label: 'Contact shadows', frames: 600, actors: 4, tick: grounding },
    moving: { label: '8 moving', frames: 900, actors: 8, tick: walk },
    firing: { label: '8 firing', frames: 900, actors: 8, tick: fireEveryWeapon },
    projectiles: { label: 'Projectile-heavy', frames: 900, actors: 8, tick: fillWithProjectiles },
    explosions: { label: 'Multiple explosions', frames: 900, actors: 8, tick: explode },
    combat: { label: '60 s combat', frames: 3600, bots: 8 },
    churn: {
        label: 'Map changes and respawns',
        frames: (CHURN_CHANGES + 1) * CHURN_FRAMES,
        actors: 8,
        tick: walk,
        beforeFrame: changeMap,
    },
}

// Tile coordinates: single tile, exposed edge, lower tier, running lane.
const stations = {
    crucible: [
        [14.5, 27],
        [5.96, 25],
        [9.5, 28],
        [17, 23, 18.3],
    ],
    spire: [
        [3.5, 22],
        [8.04, 6],
        [4.5, 13],
        [16.35, 11, 17.35],
    ],
}

function grounding({ sim, players, memo }: BenchScene) {
    const { TILE_W, TILE_H, PLAYER_HALF_H } = PhysicsConstants
    const spots =
        new URLSearchParams(location.search).get('mapfile') === 'spire'
            ? stations.spire
            : stations.crucible
    if (memo.tick === undefined) {
        memo.right = true
        players.forEach((p, i) => {
            const [x, row] = spots[i]
            sim.place(p, x * TILE_W, row * TILE_H - PLAYER_HALF_H)
        })
    }
    const tick = memo.tick ?? 0
    for (let i = 0; i < 3; i++) {
        const phase = (tick + 35 * i) % 150
        players[i].input.down = phase >= 30 && phase < 62
        players[i].input.up = phase === 85
    }
    const runner = players[3]
    const [left, , right] = spots[3]
    if (runner.x >= right * TILE_W) memo.right = false
    if (runner.x <= left * TILE_W) memo.right = true
    runner.input.right = !!memo.right
    runner.input.left = !memo.right
    memo.tick = tick + 1
}

function walk({ players, seed, memo }: BenchScene) {
    const walkers = (memo.walkers ??= players.map((_, i) => ({
        random: createRandom(seed + i),
        until: 0,
        dir: 1,
        jump: false,
        crouch: false,
    })))
    const tick = (memo.tick = (memo.tick ?? 0) + 1)
    players.forEach((player, i) => {
        const walker = walkers[i]
        if (tick >= walker.until) {
            walker.until = tick + 20 + Math.floor(walker.random() * 50)
            walker.dir = walker.random() < 0.5 ? -1 : 1
            walker.jump = walker.random() < 0.4
            walker.crouch = walker.random() < 0.15
        }
        player.input.left = walker.dir < 0
        player.input.right = walker.dir > 0
        player.input.up = walker.jump && !walker.crouch
        player.input.down = walker.crouch
        player.input.pitchDelta = Math.sin(tick / 20 + i) * 0.03
    })
}

function fireEveryWeapon(ctx: BenchScene) {
    hold(ctx, (i) => 1 + (i % (PhysicsConstants.WEAPON_COUNT - 1)))
}

function fillWithProjectiles(ctx: BenchScene) {
    hold(ctx, (i) => LAUNCHERS[i % LAUNCHERS.length])
    const random = (ctx.memo.random ??= createRandom(ctx.seed))
    const shots = (ctx.memo.shots ??= new Set<Projectile>())
    for (const shot of shots) {
        if (shot.active) continue
        shots.delete(shot)
        Render.addExplosion(shot.x, shot.y, shot.type, shot)
    }
    const live = Projectiles.getAll().filter((p) => p.active).length
    for (let n = live, made = 0; n < LIVE_PROJECTILES && made < SPAWNS_PER_TICK; n++, made++) {
        const at = openPoint(random)
        const angle = random() * Math.PI * 2
        const kind = FILL_KINDS[Math.floor(random() * FILL_KINDS.length)]
        shots.add(Projectiles.create(kind, at.x, at.y, Math.cos(angle) * 4, Math.sin(angle) * 4, 0))
    }
}

function explode({ seed, memo }: BenchScene) {
    memo.random ??= createRandom(seed)
    memo.tick = (memo.tick ?? 0) + 1
    if (memo.tick % EXPLOSION_TICKS) return
    for (let i = 0; i < EXPLOSIONS_AT_ONCE; i++) {
        const at = openPoint(memo.random)
        Render.addExplosion(at.x, at.y, FILL_KINDS[i % FILL_KINDS.length])
    }
}

async function changeMap(ctx: BenchScene, frame: number) {
    const change = Math.floor(frame / CHURN_FRAMES)
    const offset = frame % CHURN_FRAMES
    if (offset === 0) await ctx.loadMap(CHURN_MAPS[change % CHURN_MAPS.length])
    else if (offset === CHURN_FRAMES / 2 && HEAP_MARKS[change])
        await ctx.markHeap(HEAP_MARKS[change])
    else return false
    return true
}

function hold({ sim, players, memo }: BenchScene, weaponOf: (index: number) => number) {
    const tick = (memo.tick = (memo.tick ?? 0) + 1)
    players.forEach((player, i) => {
        const weapon = weaponOf(i)
        sim.equip(player, weapon)
        player.input.fire = true
        player.input.lookLeft = i % 2 === 1
        player.input.lookRight = i % 2 === 0
        player.input.pitchDelta = Math.cos(tick / 30 + i) * 0.02
    })
}

function openPoint(random: Rng): Point {
    for (let tries = 0; tries < 200; tries++) {
        const col = 1 + Math.floor(random() * (Map.getCols() - 2))
        const row = 1 + Math.floor(random() * (Map.getRows() - 2))
        if (Map.isSolid(col, row)) continue
        return {
            x: (col + 0.5) * PhysicsConstants.TILE_W,
            y: (row + 0.5) * PhysicsConstants.TILE_H,
        }
    }
    return { x: PhysicsConstants.TILE_W * 1.5, y: PhysicsConstants.TILE_H * 1.5 }
}

function motion({ players, scenario, memo }: BenchScene, frame: number) {
    const p = players[0]
    memo.spire ??= new URLSearchParams(location.search).get('mapfile') === 'spire'
    const t = frame % 120
    const cycle = t % 60
    const moving = scenario === SCENARIOS.run || scenario === SCENARIOS.reverse
    const crouch = scenario === SCENARIOS.crouch
    const slow = crouch || scenario === SCENARIOS.walk || scenario === SCENARIOS.backpedal
    const speed = moving ? 3 : slow ? 1.5 : 0
    const duration = moving ? 30 : 60
    const offset = frame % (duration * 2)
    const jumping = scenario === SCENARIOS.jump
    const jump = jumping && t >= 20 && t < 68
    const rise = jump ? (t - 20) * (68 - t) * 0.125 : 0
    p.x = p.prevX =
        (memo.spire ? 16 : jumping ? 17 : 14) * PhysicsConstants.TILE_W +
        speed * (Math.min(offset, duration * 2 - offset) - duration / 2)
    p.y = p.prevY =
        (memo.spire ? 11 : jumping ? 23 : 13) * PhysicsConstants.TILE_H -
        PhysicsConstants.PLAYER_HALF_H -
        rise
    p.velocityX = speed * (frame === 0 || (offset > 0 && offset <= duration) ? 1 : -1)
    p.velocityY = jump ? (t - 44) * 0.25 : 0
    if (scenario === SCENARIOS.reactions) {
        p.health = t < 15 ? 100 : t < 38 ? 90 : t < 62 ? 50 : 0
        p.velocityX = t === 15 ? 1 : t === 38 || t === 62 ? -1 : 0
        p.dead = t >= 62
    }
    p.cacheOnGround = !jump
    p.aimAngle = p.prevAimAngle = scenario === SCENARIOS.backpedal ? Math.PI : 0
    p.crouch = crouch && t >= 15 && t < 95
    p.currentWeapon =
        scenario === SCENARIOS.switch
            ? Math.floor(frame / 24) % 9
            : scenario === SCENARIOS.recoil
              ? Math.floor(frame / 60) % 9
              : WeaponId.SHOTGUN
    p.fireCooldown =
        (scenario === SCENARIOS.recoil || scenario === SCENARIOS.run) && cycle === 15 ? 12 : 0
}

function lighting({ players, scenario, memo }: BenchScene, frame: number) {
    const p = players[0]
    const { TILE_W: w, TILE_H: h, PLAYER_HALF_H } = PhysicsConstants
    const t = frame % 90
    memo.spire ??= new URLSearchParams(location.search).get('mapfile') === 'spire'
    const spire = memo.spire
    const wall = spire ? 16 : 13
    const floor = spire ? 11 : 9
    const lane =
        scenario === SCENARIOS.plasma ||
        scenario === SCENARIOS.rocket ||
        scenario === SCENARIOS.ceiling
    const row = lane ? (spire ? 11 : 13) : floor
    const col = lane ? (spire ? 16 : 12.6) : wall + 1.42
    p.x = p.prevX = col * w
    p.y = p.prevY = row * h - PLAYER_HALF_H
    p.velocityX = p.velocityY = p.spawnProtection = 0
    p.aimAngle = p.prevAimAngle = lane ? 0 : Math.PI
    p.cacheOnGround = true
    const plasma = scenario === SCENARIOS.plasma
    const machine = scenario === SCENARIOS.machine
    const blast = scenario === SCENARIOS.ceiling || scenario === SCENARIOS.wall
    p.currentWeapon = machine
        ? WeaponId.MACHINE
        : plasma
          ? WeaponId.PLASMA
          : scenario === SCENARIOS.shotgun
            ? WeaponId.SHOTGUN
            : WeaponId.ROCKET
    p.fireCooldown =
        !blast && (t === 15 || (machine && t > 15 && t < 46 && (t - 15) % 6 === 0)) ? 12 : 0
    if (blast && t === 15) {
        if (lane) Render.addExplosion((spire ? 16.6 : 13.6) * w, (spire ? 1.9 : 10.7) * h, 'rocket')
        else Render.addExplosion(wall * w + 10, (floor - 1.8) * h, 'rocket')
    }
    if (!lane || blast) return
    const x = p.x + 31,
        y = p.y - 7
    memo.shot ??= Projectiles.create(plasma ? 'plasma' : 'rocket', x, y, 3, 0, p.id)
    const shot = memo.shot
    shot.active = t >= 15 && t < ((spire ? 18.9 : 17.9) * w - x) / (plasma ? 4 : 2.5) + 15
    shot.x = shot.prevX = x + (t - 15) * (plasma ? 4 : 2.5)
    shot.y = shot.prevY = y
    shot.age = t - 15
}

function combatScene(ctx: BenchScene, frame: number) {
    const { players, scenario, memo } = ctx
    const p = players[0]
    if (scenario === SCENARIOS.dust) {
        const t = frame % 120
        motion(ctx, frame)
        const run = t >= 10 && t < 32
        const air = t >= 48 && t < 68
        p.x = p.prevX =
            (memo.spire ? 16 : 14) * PhysicsConstants.TILE_W +
            Math.max(0, Math.min(22, t - 10)) * 3 -
            33
        p.y = p.prevY = p.y - (air ? (t - 48) * (68 - t) * 0.3 : 0)
        p.velocityX = run ? 3 : 0
        p.velocityY = air ? (t - 58) * 0.6 : 0
        p.cacheOnGround = !air
        return
    }
    const t = frame % 60
    const cycle = Math.floor(frame / 60)
    const w = PhysicsConstants.TILE_W,
        h = PhysicsConstants.TILE_H
    memo.spire ??= new URLSearchParams(location.search).get('mapfile') === 'spire'
    p.x = p.prevX = (memo.spire ? 16 : 13) * w
    p.y = p.prevY = (memo.spire ? 11 : 13) * h - PhysicsConstants.PLAYER_HALF_H
    p.velocityX = p.velocityY = p.spawnProtection = 0
    p.cacheOnGround = true
    p.aimAngle = p.prevAimAngle = 0
    p.currentWeapon = scenario === SCENARIOS.impacts ? cycle % 9 : LAUNCHERS[cycle % 4]
    const kind = FILL_KINDS[cycle % 4]
    if (scenario === SCENARIOS.impacts) {
        memo.targets ??= targets(w, h)
        if (t === 15) for (const point of memo.targets) strike(point, p.currentWeapon, p)
    } else if (scenario === SCENARIOS.splash) {
        const x = p.x + 34,
            y = p.y
        memo.overlay ??= new URLSearchParams(location.search).has('radius')
        if (memo.overlay && t === 0) {
            memo.guide ??= world.addChild(new Graphics())
            const r =
                kind === 'plasma'
                    ? PhysicsConstants.PLASMA_SPLASH_RADIUS
                    : PhysicsConstants.getSplashRadius(p.currentWeapon)
            memo.guide.clear().circle(x, y, r).stroke({ width: 1, color: 0xffffff, alpha: 0.85 })
        }
        if (t === 15) Render.addExplosion(x, y, kind)
    } else {
        memo.trails ??= FILL_KINDS.map((k) => Projectiles.create(k, p.x, p.y, 4, 0, p.id))
        for (let i = 0; i < 4; i++) {
            const shot = memo.trails[i]
            shot.active = t >= 5 && t < 40
            shot.x = shot.prevX = p.x + 18 + (t - 5) * (memo.spire ? 2 : 4)
            shot.y = shot.prevY = p.y + 13 - i * 12
            shot.age = t
        }
    }
}

function targets(w: number, h: number) {
    const points: Point[] = []
    const grid = {
        cols: Map.getCols(),
        rows: Map.getRows(),
        tileW: w,
        tileH: h,
        solid: Map.isSolid,
    }
    for (const kind of materials[theme.id]) {
        let best: Point | undefined,
            score = Infinity
        for (let r = 4; r < Map.getRows() - 1; r++)
            for (let c = 1; c < Map.getCols() - 1; c++) {
                if (
                    materialAt(grid, theme.id, c, r) !== kind ||
                    !Map.isSolid(c, r) ||
                    Map.isSolid(c, r - 1) ||
                    Map.isSolid(c, r - 2)
                )
                    continue
                const x = (c + 0.5) * w,
                    y = r * h
                const cost =
                    Math.abs(r - 15) +
                    Math.abs(c - 10) +
                    points.reduce((s, p) => s + Math.max(0, 140 - Math.hypot(p.x - x, p.y - y)), 0)
                if (cost < score) {
                    score = cost
                    best = { x, y }
                }
            }
        if (best) points.push(best)
    }
    return points
}

function strike(point: Point, id: number, player: Player) {
    const { x, y } = point
    const shot = { startX: x, startY: y - 38, trace: point }
    if (id === WeaponId.GAUNTLET) Render.addGauntletSpark(x, y)
    else if (id === WeaponId.RAIL) Render.addRailShot(shot)
    else if (id === WeaponId.SHAFT) Render.holdBeam(player)
    else if (id === WeaponId.MACHINE || id === WeaponId.SHOTGUN)
        Render.addBulletImpact(x, y, { radius: id === WeaponId.MACHINE ? 2.5 : 1 })
    else Render.addExplosion(x, y, FILL_KINDS[LAUNCHERS.indexOf(id)])
}

function death({ players, memo, remotes }: BenchScene, frame: number) {
    const params = (memo.params ??= new URLSearchParams(location.search))
    const pose = params.get('pose'),
        fight = pose === 'fight',
        spire = params.get('mapfile') === 'spire'
    const t = frame % 162
    const dir = Number(params.get('direction')) === -1 ? -1 : 1
    const choice = Number(params.get('weapon'))
    const weapon =
        choice === WeaponId.RAIL || choice === WeaponId.ROCKET ? choice : WeaponId.MACHINE
    const edge = pose === 'edge',
        ceiling = pose === 'ceiling',
        corner = pose === 'corner'
    if (!frame) Render.setHudVisible(false)
    if (!fight) remotes.length = 1
    const row = edge || ceiling ? (spire ? 4 : 13) : 29
    const x = (edge || ceiling ? (spire ? 4 : 14) : spire ? 5.5 : 11.5) * 32
    for (let i = 0; i <= remotes.length; i++) {
        const p = players[i]
        const victim = i === 0 || (fight && i < 3)
        const side = i === 4 ? -1 : 1
        p.x = p.prevX = victim
            ? x + (edge ? dir * 57 : corner ? (spire ? 100 : 68) : 0)
            : x - dir * side * 53
        p.y = p.prevY =
            row * 16 - 24 - (pose === 'air' && victim ? 38 + Math.max(0, 30 - t) * 0.55 : 0)
        if (fight && i === 1) {
            p.x = p.prevX = spire ? 320 : 144
            p.y = p.prevY = (spire ? 6 : 25) * 16 - 24
        }
        if (fight && i === 2) {
            p.x = p.prevX = spire ? 192 : 184
            p.y = p.prevY = (spire ? 17 : 16) * 16 - 24
        }
        if (!victim && !spire && row === 29 && p.x < 352) p.y = p.prevY = 28 * 16 - 24
        if (!victim && corner) {
            p.x = p.prevX = x - 20
        }
        p.look = (Number(params.get('look')) + i) % 4
        p.facingLeft = victim ? dir > 0 : p.x > x
        p.aimAngle = p.prevAimAngle = p.facingLeft ? Math.PI : 0
        p.currentWeapon = victim ? WeaponId.SHOTGUN : weapon
        p.dead = victim && t >= 30
        p.health = p.dead ? 0 : 100
        p.crouch = victim && pose === 'crouch'
        p.cacheOnGround = !victim || pose !== 'air'
        p.velocityX = 0
        p.velocityY = p.cacheOnGround ? 0 : 1.5
        p.fireCooldown = !victim && (t === 30 || (fight && t % 24 === 0)) ? 12 : 0
        if (victim && t === 30) {
            noteHit(p, { x: p.x - dir, currentWeapon: weapon } as Player)
            if (weapon === WeaponId.RAIL)
                Render.addRailShot({
                    startX: p.x - dir * 45,
                    startY: p.y - 10,
                    trace: { x: p.x + dir * 25, y: p.y - 10 },
                })
            else strike({ x: p.x - dir * 7, y: p.y }, weapon, p)
        }
    }
}
