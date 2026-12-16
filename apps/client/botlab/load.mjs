import './env.mjs'
import { build } from 'esbuild'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import { mkdirSync } from 'node:fs'

const here = dirname(fileURLToPath(import.meta.url))
const stubs = join(here, 'stubs')
const STUBBED = [
    [/(^|\/)render(\/index)?$/, 'noop.js'],
    [/(^|\/)render\/assets$/, 'noop.js'],
    [/(^|\/)audio\/sound$/, 'noop.js'],
    [/^@game\/wasm$/, 'wasm.js'],
]

export async function loadBundle(entry) {
    const outDir = join(here, '.cache')
    mkdirSync(outDir, { recursive: true })
    const outfile = join(outDir, `${entry.replace(/\W/g, '_')}.mjs`)
    await build({
        entryPoints: [resolve(here, entry)],
        bundle: true,
        format: 'esm',
        platform: 'node',
        target: 'node22',
        outfile,
        logLevel: 'error',
        plugins: [stubPlugin()],
    })
    return import(`${pathToFileURL(outfile).href}?t=${Date.now()}`)
}

function stubPlugin() {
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
