import { loadBundle } from './load.ts'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { RecordFrame, RecordStream } from '../src/game/recorder'

const FLAG = {
    UP: 1,
    DOWN: 2,
    LEFT: 4,
    RIGHT: 8,
    FIRE: 16,
    GROUNDED: 32,
    CROUCH: 64,
    FACING_LEFT: 128,
    DEAD: 256,
}
const RATE_FEATURES = [
    'moveFraction',
    'stillFraction',
    'airFraction',
    'crouchFraction',
    'jumpsPerMin',
    'doubleJumpShare',
    'facingFlipsPerMin',
    'keyChangesPerSec',
    'fireDuty',
    'firePressesPerMin',
] as const
const DIST_FEATURES = ['pitchSpeed', 'holdTicks', 'speed'] as const

const [humanPath, map = 'crucible', ticks = '6000', level = 'veteran'] = process.argv.slice(2)
const lab = await loadBundle<typeof import('./arena')>('arena.ts')

type RateFeature = (typeof RATE_FEATURES)[number]
type DistFeature = (typeof DIST_FEATURES)[number]

interface Features {
    rates: Record<RateFeature, number>
    dists: Record<DistFeature, number[]>
}

const bots = await botStreams(map, Number(ticks), level)
const humans = humanPath ? loadStreams(humanPath).filter((s) => !s.bot) : []
const botFeatures = merge(bots.map(features))
const humanFeatures = humans.length ? merge(humans.map(features)) : null

const rows: Record<'feature' | 'bot' | 'human' | 'ratio', string | number>[] = RATE_FEATURES.map(
    (key) => ({
        feature: key,
        bot: fmt(botFeatures.rates[key]),
        human: humanFeatures ? fmt(humanFeatures.rates[key]) : '-',
        ratio: humanFeatures?.rates[key]
            ? fmt(botFeatures.rates[key] / humanFeatures.rates[key])
            : '-',
    }),
)
for (const key of DIST_FEATURES) {
    rows.push({
        feature: `${key} p50/p90`,
        bot: `${fmt(quantile(botFeatures.dists[key], 0.5))}/${fmt(quantile(botFeatures.dists[key], 0.9))}`,
        human: humanFeatures
            ? `${fmt(quantile(humanFeatures.dists[key], 0.5))}/${fmt(quantile(humanFeatures.dists[key], 0.9))}`
            : '-',
        ratio: humanFeatures
            ? `KS ${fmt(ks(botFeatures.dists[key], humanFeatures.dists[key]))}`
            : '-',
    })
}
console.table(rows)
if (!humanFeatures)
    console.log('No human recording given: pass a record JSON file or a folder of them.')

async function botStreams(mapName: string, totalTicks: number, level: string) {
    const text = readFileSync(new URL(`../public/maps/${mapName}.txt`, import.meta.url), 'utf8')
    lab.registerBakedGraph(
        JSON.parse(
            readFileSync(new URL(`../public/maps/${mapName}.nav.json`, import.meta.url), 'utf8'),
        ),
    )
    const arena = lab.createArena({ mapText: text, seed: 11 })
    arena.addBot({ level: level })
    arena.addBot({ level: level })
    const recorder = lab.createRecorder({ map: mapName, tickMillis: 20 })
    for (let t = 0; t < totalTicks; t++) {
        arena.step()
        recorder.capture(arena.players, () => true)
    }
    return recorder.toJSON().streams
}

function loadStreams(path: string): RecordStream[] {
    const files = statSync(path).isDirectory()
        ? readdirSync(path)
              .filter((f) => f.endsWith('.json'))
              .map((f) => join(path, f))
        : [path]
    return files.flatMap((file) => JSON.parse(readFileSync(file, 'utf8')).streams)
}

function features(stream: RecordStream): Features & { n: number } {
    const alive = stream.frames.filter((f) => !(f[5] & FLAG.DEAD))
    const n = Math.max(1, alive.length)
    const minutes = (n * 20) / 60000
    const count = (fn: (frame: RecordFrame) => unknown) => alive.filter(fn).length
    let jumps = 0
    let doubles = 0
    let flips = 0
    let keyChanges = 0
    let firePresses = 0
    let lastJumpTick = -100
    const pitchSpeed: number[] = []
    const holdTicks: number[] = []
    const speed: number[] = []
    let hold = 0
    for (let i = 1; i < alive.length; i++) {
        const [tick, , , vx, , flags, pitch] = alive[i]
        const prev = alive[i - 1]
        if (tick !== prev[0] + 1) {
            hold = 0
            continue
        }
        const pf = prev[5]
        if (flags & FLAG.UP && !(pf & FLAG.UP) && pf & FLAG.GROUNDED) {
            jumps++
            if (tick - lastJumpTick < 90) doubles++
            lastJumpTick = tick
        }
        if ((flags ^ pf) & FLAG.FACING_LEFT) flips++
        if ((flags ^ pf) & 15) keyChanges++
        if (flags & FLAG.FIRE && !(pf & FLAG.FIRE)) firePresses++
        pitchSpeed.push(Math.abs(pitch - prev[6]))
        speed.push(Math.abs(vx))
        const moving = flags & (FLAG.LEFT | FLAG.RIGHT)
        if (moving && (flags & 12) === (pf & 12)) hold++
        else {
            if (hold > 0) holdTicks.push(hold)
            hold = moving ? 1 : 0
        }
    }
    return {
        n,
        rates: {
            moveFraction: count((f) => f[5] & (FLAG.LEFT | FLAG.RIGHT)) / n,
            stillFraction: count((f) => Math.abs(f[3]) < 0.1 && f[5] & FLAG.GROUNDED) / n,
            airFraction: count((f) => !(f[5] & FLAG.GROUNDED)) / n,
            crouchFraction: count((f) => f[5] & FLAG.CROUCH) / n,
            jumpsPerMin: jumps / minutes,
            doubleJumpShare: doubles / Math.max(1, jumps),
            facingFlipsPerMin: flips / minutes,
            keyChangesPerSec: keyChanges / (minutes * 60),
            fireDuty: count((f) => f[5] & FLAG.FIRE) / n,
            firePressesPerMin: firePresses / minutes,
        },
        dists: { pitchSpeed, holdTicks, speed },
    }
}

function merge(list: ReturnType<typeof features>[]): Features {
    const total = list.reduce((s, f) => s + f.n, 0) || 1
    const rates = {} as Features['rates']
    for (const key of RATE_FEATURES)
        rates[key] = list.reduce((s, f) => s + f.rates[key] * f.n, 0) / total
    const dists = {} as Features['dists']
    for (const key of DIST_FEATURES)
        dists[key] = list.flatMap((f) => f.dists[key]).sort((a, b) => a - b)
    return { rates, dists }
}

function ks(a: number[], b: number[]) {
    if (!a.length || !b.length) return NaN
    let i = 0
    let j = 0
    let d = 0
    while (i < a.length && j < b.length) {
        if (a[i] <= b[j]) i++
        else j++
        d = Math.max(d, Math.abs(i / a.length - j / b.length))
    }
    return d
}

function quantile(sorted: number[], q: number) {
    return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : NaN
}

function fmt(v: number) {
    return Number.isFinite(v) ? +v.toFixed(3) : '-'
}
