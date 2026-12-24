import { loadBundle } from './load.ts'
import { readFileSync } from 'node:fs'
import type { Point } from '../src/themes/types'

const FIXTURES = ['flat', 'crawl', 'shelf', 'gap', 'stairs', 'drop', 'divider']
const SEEDS = [1, 2, 3, 5, 8, 13, 21, 34]
const CAP = 500
const REACH = 24

type Cell = [col: number, row: number]

interface Fixture {
    start: Cell
    target: Cell
}

interface Run {
    reached: boolean
    ticks: number
    jumps: number
    failures: number
    loops: number
}

const lab = await loadBundle<typeof import('./arena')>('arena.ts')
const only = process.argv[2]?.split(',')
const level = process.argv[3] ?? 'veteran'
const results: object[] = []

for (const name of FIXTURES.filter((f) => !only || only.includes(f))) {
    const mapText = readFileSync(new URL(`fixtures/${name}.txt`, import.meta.url), 'utf8')
    const spec: Fixture = JSON.parse(
        readFileSync(new URL(`fixtures/${name}.json`, import.meta.url), 'utf8'),
    )
    const runs: Run[] = []
    for (const seed of SEEDS) runs.push(runPursuit(mapText, spec, seed))
    const reached = runs.filter((r) => r.reached)
    const ticks = runs.map((r) => (r.reached ? r.ticks : CAP)).sort((a, b) => a - b)
    results.push({
        fixture: name,
        reached: `${reached.length}/${runs.length}`,
        median: ticks[Math.floor(ticks.length / 2)],
        p95: ticks[Math.ceil(ticks.length * 0.95) - 1],
        jumps: runs.map((r) => r.jumps).join(','),
        failures: runs.reduce((s, r) => s + r.failures, 0),
        loops: runs.reduce((s, r) => s + r.loops, 0),
    })
}
console.table(results)

function runPursuit(mapText: string, spec: Fixture, seed: number): Run {
    const arena = lab.createArena({ mapText, seed })
    const target = arena.addDummy(at(spec.target))
    const bot = arena.addBot({
        level,
        passive: true,
        at: at(spec.start),
        goalOverride: (graph) => lab.nearestNode(graph, target.x, target.y),
    })
    let jumps = 0
    let failures = 0
    const takeoffs: number[] = []
    let loops = 0
    for (let t = 1; t <= CAP; t++) {
        const wasGrounded = bot.player.isOnGround()
        arena.step()
        if (bot.executor.event === 2) failures++
        if (wasGrounded && !bot.player.isOnGround() && bot.player.velocityY < 0) {
            jumps++
            takeoffs.push(bot.player.x)
            if (takeoffs.length >= 3) {
                const [a, b, c] = takeoffs.slice(-3)
                if (Math.abs(a - b) < 8 && Math.abs(b - c) < 8) loops++
            }
        }
        const d = Math.hypot(bot.player.x - target.x, bot.player.y - target.y)
        if (d <= REACH && bot.player.isOnGround())
            return { reached: true, ticks: t, jumps, failures, loops }
    }
    return { reached: false, ticks: CAP, jumps, failures, loops }
}

function at([col, row]: Cell): Point {
    const { TILE_W, TILE_H, PLAYER_HALF_H } = lab.PhysicsConstants
    return { x: col * TILE_W + TILE_W / 2, y: row * TILE_H - PLAYER_HALF_H }
}
