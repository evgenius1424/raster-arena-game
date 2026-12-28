import { readFileSync } from 'node:fs'
import { loadArena } from './load.ts'
import { playLastTwo, TICKS_PER_SECOND } from './lastTwo.ts'
import { answerJob, inParallel, isWorker } from './parallel.ts'

const [
    level = 'rookie',
    seeds = '40',
    maps = 'crucible,spire,bornagain,facecontrol,overlook,caldera',
] = process.argv.slice(2)
const lab = await loadArena()

if (isWorker) await answerJob(stallsOn)
else {
    const names = maps.split(',')
    const rows = await inParallel<string, ReturnType<typeof stallsOn>>(import.meta.url, names)
    console.table(names.map((map, i) => ({ map, ...rows[i] })))
}

function stallsOn(map: string) {
    const mapText = readFileSync(new URL(`../public/maps/${map}.txt`, import.meta.url), 'utf8')
    const rounds = Array.from({ length: Number(seeds) }, (_, i) =>
        playLastTwo(lab, mapText, i + 1, level),
    )
    const reasons = rounds.flatMap((round) => round.reasons)
    const sum = (key: 'alive' | 'stuck') => rounds.reduce((total, round) => total + round[key], 0)
    return {
        roundS: spread(rounds.map(({ ticks }) => ticks)),
        withoutHitS: spread(rounds.map(({ quiet }) => quiet)),
        inOnePlace: share(sum('stuck'), sum('alive')),
        longestStayS: spread(rounds.map(({ longestStay }) => longestStay)),
        doing: [...new Set(reasons)]
            .map((reason) => ({ reason, count: reasons.filter((r) => r === reason).length }))
            .sort((a, b) => b.count - a.count)
            .map(({ reason, count }) => `${reason} ${share(count, reasons.length)}`)
            .join(', '),
    }
}

function spread(ticks: number[]) {
    ticks.sort((a, b) => a - b)
    const at = (part: number) => ticks[Math.floor(part * (ticks.length - 1))] / TICKS_PER_SECOND
    return `${at(0.5).toFixed(0)} / ${at(0.9).toFixed(0)} / ${at(1).toFixed(0)}`
}

function share(part: number, whole: number) {
    return `${Math.round((100 * part) / (whole || 1))}%`
}
