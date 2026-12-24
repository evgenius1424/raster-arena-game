import { defineConfig, type Plugin } from 'vite'
import viteReact from '@vitejs/plugin-react'
import { guidePlugin } from './src/guide/plugin'
import { loaderPlugin } from './src/loader/plugin'
import { scriptPolicyPlugin } from './src/security/plugin'

const PIXI_WITHOUT_WEBGL =
    /\/renderers\/(gpu|canvas)\/(pipeline\/|renderTarget\/(?=Canvas))?\w+\.mjs$|\/(Gpu|Canvas)(Batch|Graphics|Mesh)Adapt[eo]r\.mjs$/

export default defineConfig({
    build: {
        cssCodeSplit: false,
        rolldownOptions: {
            input: {
                main: 'index.html',
                guide: 'guide.html',
                lab: 'lab.html',
            },
            output: {
                codeSplitting: {
                    includeDependenciesRecursively: false,
                    groups: [
                        { name: 'pixi-fallback', test: PIXI_WITHOUT_WEBGL, priority: 1 },
                        { name: 'pixi', test: /\/pixi\.js\// },
                    ],
                },
            },
        },
    },
    plugins: [viteReact(), loaderPlugin(), guidePlugin(), scriptPolicyPlugin()],
    worker: { plugins: () => [silentThemes()] },
    publicDir: 'public',
})

function silentThemes(): Plugin {
    return {
        name: 'silent-themes',
        transform(code, id) {
            if (!/\/themes\/\w+\/sound\.ts$/.test(id)) return
            const names = code.matchAll(/export const (\w+)/g)
            return Array.from(names, ([, name]) => `export const ${name} = undefined`).join('\n')
        },
    }
}
