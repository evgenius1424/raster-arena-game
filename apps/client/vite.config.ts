import { defineConfig } from 'vite'
import viteReact from '@vitejs/plugin-react'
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
    plugins: [viteReact(), loaderPlugin(), guidePlugin()],
    publicDir: 'public',
})
