import { readFileSync, writeFileSync } from 'node:fs'
import { loadBundle } from './load.mjs'
const [out, map, n, ticks, seed = '1'] = process.argv.slice(2)
const lab = await loadBundle('record-entry.js')
const mapText = readFileSync(new URL(`../public/maps/${map}.txt`, import.meta.url), 'utf8')
const mix = ['regular', 'veteran', 'rookie', 'veteran', 'regular', 'nightmare', 'rookie', 'veteran']
const r = lab.record({ mapText, seed: +seed, levels: mix.slice(0, +n), ticks: +ticks })
writeFileSync(out, r.out)
console.log(map, n, 'kills', r.kills)
