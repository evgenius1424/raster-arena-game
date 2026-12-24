import { loadBundle } from './load.ts'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import type { Bot } from '../src/bot/bot'

const SPACE: Record<string, [low: number, high: number, kind?: 'int']> = {
    goalRange: [0.4, 3],
    goalSight: [0.3, 3],
    goalHeight: [0, 1.5],
    goalItem: [0.3, 3],
    goalDanger: [0, 2.5],
    goalStickiness: [0, 1],
    retreatHealth: [20, 70, 'int'],
    pressureHealth: [50, 100, 'int'],
    dodgeHorizon: [20, 50, 'int'],
    jukeInterval: [12, 50, 'int'],
    jukeJumpChance: [0, 0.8],
    hopChance: [0.2, 1],
    weaponSwitchMargin: [0.05, 0.6],
}
const MAPS = ['crucible', 'spire']
const POOL_SIZE = 4
const MIN_WIN_RATE = 0.55
const VALIDATION_SEEDS = [20, 21, 22, 23, 24, 25, 26, 27, 28, 29]

type Params = Record<string, number>

interface Accepted {
    iteration: number
    diff: number
    changed: string[]
}

interface Tuned {
    params: Params
    history?: Accepted[]
}

interface TuneMap {
    name: string
    text: string
}

const args: Partial<Record<string, string>> = Object.fromEntries(
    process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')),
)
const iterations = Number(args.iterations ?? 30)
const seedCount = Number(args.seeds ?? 6)
const ticks = Number(args.ticks ?? 3000)
const outFile = new URL('../src/bot/tuned.json', import.meta.url)

const lab = await loadBundle<typeof import('./arena')>('arena.ts')
const maps = MAPS.map((name) => {
    const text = readFileSync(new URL(`../public/maps/${name}.txt`, import.meta.url), 'utf8')
    lab.registerBakedGraph(
        JSON.parse(
            readFileSync(new URL(`../public/maps/${name}.nav.json`, import.meta.url), 'utf8'),
        ),
    )
    return { name, text }
})

const start: Tuned = existsSync(outFile)
    ? JSON.parse(readFileSync(outFile, 'utf8'))
    : { params: {} }
let champion: Params = { ...start.params }
const pool = [champion]
const history: Accepted[] = start.history ?? []
let rng = Number(args.seed ?? Date.now() % 100000)

for (let i = 0; i < iterations; i++) {
    const candidate = mutate(champion)
    const seeds = Array.from({ length: seedCount }, (_, k) => 1000 + i * seedCount + k)
    const results = pool.map((opponent) => duelSeries(candidate, opponent, seeds))
    const total = results.reduce((s, r) => s + r.diff, 0)
    const wins = results.reduce((s, r) => s + r.wins, 0)
    const games = results.reduce((s, r) => s + r.games, 0)
    const accepted = total > 0 && results.every((r) => r.diff >= 0) && wins >= games * MIN_WIN_RATE
    const changed = diffKeys(candidate, champion)
    console.log(
        `#${i + 1} ${accepted ? 'ACCEPT' : 'reject'} diff=${total} ` +
            results.map((r) => `${r.wins}/${r.games}`).join(' ') +
            ` ${changed.map((k) => `${k}=${candidate[k]}`).join(' ')}`,
    )
    if (!accepted) continue
    champion = candidate
    pool.push(candidate)
    if (pool.length > POOL_SIZE) pool.shift()
    history.push({ iteration: history.length + 1, diff: total, changed })
}
const validation = duelSeries(champion, {}, VALIDATION_SEEDS)
console.log(
    `validation vs defaults: diff=${validation.diff} wins=${validation.wins}/${validation.games}`,
)
if (validation.diff > 0 && validation.wins > validation.losses) {
    writeFileSync(
        outFile,
        JSON.stringify({ params: champion, history, validation }, null, 4) + '\n',
    )
    console.log('saved', JSON.stringify(champion))
} else {
    console.log('champion did not beat defaults on held-out seeds; tuned.json unchanged')
}

function duelSeries(a: Params, b: Params, seeds: number[]) {
    let diff = 0
    let wins = 0
    let losses = 0
    let games = 0
    for (const map of maps) {
        for (const seed of seeds) {
            for (const swap of [false, true]) {
                const score = duel(map, seed, swap ? b : a, swap ? a : b) * (swap ? -1 : 1)
                diff += score
                wins += score > 0 ? 1 : 0
                losses += score < 0 ? 1 : 0
                games++
            }
        }
    }
    return { diff, wins, losses, games }
}

function duel(map: TuneMap, seed: number, paramsA: Params, paramsB: Params) {
    lab.setTunedParams({})
    const arena = lab.createArena({ mapText: map.text, seed })
    const a = arena.addBot({ params: paramsA })
    const b = arena.addBot({ params: paramsB })
    for (let t = 0; t < ticks; t++) arena.step()
    const frags = (bot: Bot) =>
        arena.kills.filter((k) => k.attacker === bot.player.id && k.victim !== bot.player.id)
            .length -
        arena.kills.filter((k) => k.victim === bot.player.id && k.attacker === bot.player.id).length
    return frags(a) - frags(b)
}

function mutate(params: Params) {
    const keys = Object.keys(SPACE)
    const next = { ...params }
    const count = 1 + Math.floor(random() * 3)
    for (let i = 0; i < count; i++) {
        const key = keys[Math.floor(random() * keys.length)]
        const [lo, hi, kind] = SPACE[key]
        const base = next[key] ?? (lab.DEFAULT_PARAMS as unknown as Params)[key]
        let value = clamp(base + gaussian() * (hi - lo) * 0.15, lo, hi)
        value = kind === 'int' ? Math.round(value) : Math.round(value * 1000) / 1000
        next[key] = value
    }
    return next
}

function diffKeys(a: Params, b: Params) {
    return Object.keys(a).filter((k) => a[k] !== b[k])
}

function random() {
    rng = (rng * 1664525 + 1013904223) % 4294967296
    return rng / 4294967296
}

function gaussian() {
    return Math.sqrt(-2 * Math.log(random() || 1e-9)) * Math.cos(2 * Math.PI * random())
}

function clamp(v: number, lo: number, hi: number) {
    return Math.max(lo, Math.min(hi, v))
}
