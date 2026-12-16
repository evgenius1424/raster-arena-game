import { defineConfig } from 'vite'
import viteReact from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

export default defineConfig({
    build: {
        cssCodeSplit: false,
        rollupOptions: {
            input: {
                main: 'index.html',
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
    plugins: [tsconfigPaths({ projects: ['./tsconfig.json'] }), viteReact()],
    publicDir: 'public',
    server: {
        proxy: {
            '/api': {
                target: `http://localhost:${process.env['API_PORT'] ?? 3002}`,
                changeOrigin: true,
            },
        },
    },
})
