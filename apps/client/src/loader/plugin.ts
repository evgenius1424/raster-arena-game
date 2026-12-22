import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

type Glow = { ground: string; image: string }

export function loaderPlugin(): Plugin {
    return {
        name: 'loader',
        transformIndexHtml: (html) => html.replace('<!--loader-->', loaderHtml),
    }
}

export function loaderHtml() {
    const glows: Record<string, Glow> = JSON.parse(read('glows.json'))
    const styles = Object.entries(glows).map(
        ([id, { ground, image }]) =>
            `#loader[data-theme='${id}']{--ground:${ground};--glow:url(${image})}`,
    )
    return [
        `<style>${read('loader.css')}${styles.join('')}</style>`,
        read('loader.html'),
        `<script>${read('start.js')}</script>`,
    ].join('\n')
}

function read(file: string) {
    return readFileSync(new URL(file, import.meta.url), 'utf8').trim()
}
