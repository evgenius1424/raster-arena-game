import { defineConfig } from 'vite'
import viteReact from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'
import { guidePlugin } from './src/guide/plugin'
import { loaderPlugin } from './src/loader/plugin'

export default defineConfig({
    build: {
        cssCodeSplit: false,
        rollupOptions: {
            input: {
                main: 'index.html',
                guide: 'guide.html',
                lab: 'lab.html',
            },
            output: {
                manualChunks(id) {
                    if (id.includes('/pixi.js/') || id.includes('/pixi.js@')) {
                        return 'pixi'
                    }
                },
            },
        },
    },
    plugins: [
        tsconfigPaths({ projects: ['./tsconfig.json'] }),
        viteReact(),
        loaderPlugin(),
        guidePlugin(),
    ],
    publicDir: 'public',
})
