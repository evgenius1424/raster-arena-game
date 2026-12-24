import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { guideHtml, llmsText } from './render'

const GAME_STYLES = /<link rel="stylesheet"[^>]*>/

export function guidePlugin(): Plugin {
    return {
        name: 'guide',
        transformIndexHtml: {
            order: 'post',
            handler: (html, { path }) => (path === '/guide.html' ? fillGuide(html) : html),
        },
        generateBundle() {
            this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsText() })
        },
    }
}

function fillGuide(html: string) {
    const styles = readFileSync(new URL('guide.css', import.meta.url), 'utf8').trim()
    return html
        .replace(GAME_STYLES, '')
        .replace('<!--guide-styles-->', () => `<style>${styles}</style>`)
        .replace('<!--guide-->', guideHtml)
}
