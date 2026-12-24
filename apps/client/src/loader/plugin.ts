import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import type { Plugin } from 'vite'
import { MAPS } from '../ui/menu/catalog'

type Glow = { name: string; ground: string; image: string }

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
    const names = JSON.stringify({
        themes: Object.fromEntries(Object.entries(glows).map(([id, { name }]) => [id, name])),
        maps: Object.fromEntries(MAPS.map(({ id, name }) => [id, name])),
    })
    const { code: script } = transformSync(read('start.ts'), { loader: 'ts', charset: 'utf8' })
    return [
        `<style>${read('../ui/menu/title.css')}${read('loader.css')}${styles.join('')}</style>`,
        read('loader.html'),
        `<script>${script.replace('LOADER_NAMES', () => names)}</script>`,
    ].join('\n')
}

function read(file: string) {
    return readFileSync(new URL(file, import.meta.url), 'utf8').trim()
}
