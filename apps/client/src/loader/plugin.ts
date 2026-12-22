import { readFileSync, readdirSync, existsSync } from 'node:fs'
import type { Plugin } from 'vite'

const THEMES_DIR = new URL('../themes/', import.meta.url)

export function loaderPlugin(): Plugin {
    return {
        name: 'loader',
        transformIndexHtml: (html) => html.replace('<!--loader-->', () => loaderHtml()),
    }
}

export function loaderHtml() {
    const scenes = readdirSync(THEMES_DIR)
        .filter((id) => existsSync(sceneUrl(id)))
        .map((id) => `<template data-loader="${id}">${read(sceneUrl(id))}</template>`)
    const markup = [
        `<style>${read(new URL('loader.css', import.meta.url))}</style>`,
        read(new URL('loader.html', import.meta.url)),
        ...scenes,
    ]
    const script = read(new URL('start.js', import.meta.url))
    return `${markup.join('').replace(/\s*\n\s*/g, ' ')}<script>${script}</script>`
}

function sceneUrl(id: string) {
    return new URL(`${id}/loader.html`, THEMES_DIR)
}

function read(url: URL) {
    return readFileSync(url, 'utf8').trim()
}
