import { readFileSync } from 'node:fs'
import { loadArena } from './load.ts'
import { answerJob, inParallel, isWorker } from './parallel.ts'

const [ticks = '6000', seeds = '6', maps = 'crucible,spire,bornagain'] = process.argv.slice(2)
const lab = await loadArena()
const levels = lab.LEVELS.map(({ id }) => id)
const mapTexts = maps
    .split(',')
    .map((map) => readFileSync(new URL(`../public/maps/${map}.txt`, import.meta.url), 'utf8'))

if (isWorker) await answerJob(([level, rival]: Pair) => against(level, rival))
else await climb()

type Pair = [level: string, rival: string]

interface Total {
    frags: number
    deaths: number
    shots: number
    hits: number
}

async function climb() {
    const pairs = [
        ...levels.map((level): Pair => [level, 'veteran']),
        ...levels.slice(1).map((level, i): Pair => [level, levels[i]]),
    ]
    const scores = await inParallel<Pair, ReturnType<typeof against>>(import.meta.url, pairs)
    console.table(levels.map((level, i) => ({ level, ...scores[i] })))
    console.table(
        levels
            .slice(1)
            .map((level, i) => ({ level, below: levels[i], ...scores[levels.length + i] })),
    )
}

function against(level: string, rival: string) {
    const total: Total = { frags: 0, deaths: 0, shots: 0, hits: 0 }
    for (const mapText of mapTexts) {
        for (let seed = 1; seed <= Number(seeds); seed++) duel(mapText, seed, [level, rival], total)
    }
    const minutes = (mapTexts.length * Number(seeds) * Number(ticks) * 0.02) / 60
    return {
        fragsPerMin: +(total.frags / minutes).toFixed(2),
        deathsPerMin: +(total.deaths / minutes).toFixed(2),
        fragShare: `${Math.round((100 * total.frags) / (total.frags + total.deaths))}%`,
        accuracy: `${Math.round((100 * total.hits) / total.shots)}%`,
        shotsPerMin: Math.round(total.shots / minutes),
    }
}

function duel(mapText: string, seed: number, pair: string[], total: Total) {
    const arena = lab.createArena({ mapText, seed })
    const order = seed % 2 ? pair : [...pair].reverse()
    const bots = order.map((level) => arena.addBot({ level }))
    const bot = bots[order.indexOf(pair[0])]
    for (let t = 0; t < Number(ticks); t++) arena.step()
    const id = bot.player.id
    total.frags += arena.kills.filter((k) => k.attacker === id && k.victim !== id).length
    total.deaths += arena.kills.filter((k) => k.victim === id && k.attacker !== id).length
    const { shots, hits } = arena.sim.matchState().players.find((p) => p.id === id)!
    total.shots += shots
    total.hits += hits
}
