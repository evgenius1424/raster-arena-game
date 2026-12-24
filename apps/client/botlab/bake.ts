import { loadBundle } from './load.ts'
import { readFileSync, writeFileSync } from 'node:fs'

const maps = (process.argv[2] ?? 'crucible,spire,bornagain,facecontrol,overlook,caldera').split(',')
const budget = Number(process.argv[3] ?? 300)
const lab = await loadBundle<typeof import('./bake-entry')>('bake-entry.ts')

for (const name of maps) {
    const url = new URL(`../public/maps/${name}.txt`, import.meta.url)
    const result = lab.bake(readFileSync(url, 'utf8'), { budget })
    writeFileSync(
        new URL(`../public/maps/${name}.nav.json`, import.meta.url),
        JSON.stringify(result.data),
    )
    const s = result.stats
    console.log(
        `${name}: ${result.edges} edges (${s.edges} jumps), build ${result.built.toFixed(0)} ms, ` +
            `climb improved ${s.improved}/${s.edges} jumps, total jump ticks ${s.ticksBefore} -> ${s.ticksAfter}, ` +
            `${s.evaluations} evaluations, restore ${result.restoreMs.toFixed(1)} ms (${result.restoredEdges} edges)`,
    )
}
