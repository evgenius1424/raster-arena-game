import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

// Run from apps/client with the path to main's apps/client and Playwright installed.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
    const page = await browser.newPage()
    for (const [name, root] of [
        ['before', process.argv[2]],
        ['after', '.'],
    ]) {
        const bundle = await build({
            absWorkingDir: resolve(root),
            stdin: {
                contents:
                    "export {getTheme} from './src/themes';export {Map as arena} from './src/game/map';export {hashString} from './src/core/random'",
                resolveDir: resolve(root),
            },
            bundle: true,
            format: 'iife',
            globalName: name,
            write: false,
        })
        await page.addScriptTag({ content: bundle.outputFiles[0].text })
    }
    for (const map of ['crucible', 'spire', 'bornagain', 'facecontrol', 'overlook']) {
        const result = await page.evaluate(
            compare,
            readFileSync('public/maps/' + map + '.txt', 'utf8'),
        )
        console.log(map, result)
        assert.ok(result.after <= 1.2 * result.before)
    }
} finally {
    await browser.close()
}

function compare(text) {
    const rows = text.trimEnd().split('\n')
    function grid(arena) {
        return {
            rows: arena.getRows(),
            cols: arena.getCols(),
            tileW: 32,
            tileH: 16,
            solid: arena.isSolid,
            team: (x, y) =>
                rows[y]?.[x] === '1' ? 'red' : rows[y]?.[x] === '2' ? 'blue' : 'neutral',
            reserved: (x, y) => !' 012'.includes(rows[y]?.[x] ?? ' '),
        }
    }
    const versions = [window.before, window.after]
    for (const v of versions) v.arena.loadFromText(text)
    const map = grid(versions[0].arena)
    const seed = versions[0].hashString('1')
    function bake(v, id) {
        return v.getTheme(id).bakeMap(grid(v.arena), seed, 1, { props: [], lamps: [], bulbs: [] })
    }
    function sample(v, id) {
        const proto = CanvasRenderingContext2D.prototype
        const original = proto.roundRect
        const outline = []
        proto.roundRect = function (...args) {
            if (args[2] === 32 && args[3] === 16) outline.push(args)
            return original.apply(this, args)
        }
        try {
            const c = bake(v, id)
            const landing = []
            const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
            for (let y = 0; y < map.rows; y++)
                for (let x = 0; x < map.cols; x++) {
                    if (!map.solid(x, y) || map.solid(x, y - 1)) continue
                    const start = (y * 16 * c.width + x * 32) * 4
                    landing.push(...pixels.slice(start, start + 32 * 4))
                }
            return {
                outline: JSON.stringify(outline),
                landing: landing.join(),
                pixels: c.toDataURL(),
            }
        } finally {
            proto.roundRect = original
        }
    }
    for (const id of ['foundry', 'wizard', 'noir', 'christmas']) {
        const [a, b] = versions.map((v) => sample(v, id))
        if (b.pixels !== sample(versions[1], id).pixels) throw Error(id + ' unstable')
        if (id !== 'foundry') {
            if (a.pixels !== b.pixels) throw Error(id + ' changed')
        } else {
            if (
                a.outline === '[]' ||
                a.outline !== b.outline ||
                !a.landing ||
                a.landing !== b.landing
            )
                throw Error('outline or landing changed')
            if (a.pixels === b.pixels) throw Error('missing depth')
        }
    }
    const times = [[], []]
    for (let i = 0; i < 21; i++)
        for (const [j, v] of versions.entries()) {
            const start = performance.now()
            const canvas = bake(v, 'foundry')
            if (i) times[j].push(performance.now() - start)
            canvas.width = 0
        }
    const [before, after] = times.map((t) => {
        t.sort((a, b) => a - b)
        return (t[9] + t[10]) / 2
    })
    return { before, after }
}
