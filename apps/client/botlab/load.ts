import './env.ts'
import { build, type Plugin } from 'esbuild'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { mkdirSync, readdirSync, readFileSync, renameSync } from 'node:fs'

const here = dirname(fileURLToPath(import.meta.url))
const stubs = join(here, 'stubs')
const STUBBED: [pattern: RegExp, file: string][] = [
    [/(^|\/)render(\/index)?$/, 'noop.ts'],
    [/(^|\/)audio\/sound$/, 'noop.ts'],
    [/^@game\/game-wasm$/, 'wasm.ts'],
]

const MAPS = new URL('../public/maps/', import.meta.url)

export async function loadArena() {
    const lab = await loadBundle<typeof import('./arena')>('arena.ts')
    for (const file of readdirSync(MAPS)) {
        if (!file.endsWith('.nav.json')) continue
        lab.registerBakedGraph(JSON.parse(readFileSync(new URL(file, MAPS), 'utf8')))
    }
    return lab
}

export async function loadBundle<T>(entry: string): Promise<T> {
    const outDir = join(here, '.cache')
    mkdirSync(outDir, { recursive: true })
    const outfile = join(outDir, `${entry.replace(/\W/g, '_')}.mjs`)
    const partial = `${outfile}.${process.pid}`
    await build({
        entryPoints: [resolve(here, entry)],
        bundle: true,
        format: 'esm',
        platform: 'node',
        target: 'node22',
        outfile: partial,
        logLevel: 'error',
        plugins: [stubPlugin()],
    })
    renameSync(partial, outfile)
    return import(`${pathToFileURL(outfile).href}?t=${Date.now()}`)
}

function stubPlugin(): Plugin {
    return {
        name: 'botlab-stubs',
        setup(b) {
            b.onResolve({ filter: /.*/ }, (args) => {
                if (args.importer.includes('/botlab/stubs/')) return null
                for (const [pattern, file] of STUBBED) {
                    if (pattern.test(args.path)) return { path: join(stubs, file) }
                }
                return null
            })
        },
    }
}
