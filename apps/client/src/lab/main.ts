import './lab.css'
import { hashString, type PixelBuffer } from '@game/sprites'
import { getTheme, listThemes, type MapGrid } from '../themes'
import { mountPanTest } from './panTest'
import { mountCharacters } from './characters'

const TILE_W = 32
const TILE_H = 16
const MAPS = ['dm2', 't4']
const SOLID: Record<string, 'neutral' | 'red' | 'blue'> = {
    '0': 'neutral',
    '1': 'red',
    '2': 'blue',
}

const params = new URLSearchParams(location.search)
const state = {
    theme: params.get('theme') ?? 'foundry',
    map: params.get('map') ?? 'dm2',
    seed: params.get('seed') ?? '',
    zoom: Number(params.get('zoom') ?? 2),
}

const root = document.getElementById('lab') as HTMLElement
render()

async function render() {
    syncUrl()
    root.innerHTML = ''
    root.append(header())
    const theme = getTheme(state.theme)
    const mapText = await fetch(`/maps/${state.map}.txt`).then((r) => r.text())
    const grid = parseMap(mapText)
    const seed = state.seed ? hashString(state.seed) : hashString(`${state.map}`)

    const started = performance.now()
    const baked = theme.bakeMap(grid, seed)
    const bakeMs = performance.now() - started

    root.append(
        section(`Map bake · ${state.map}`, [
            figure(baked, state.zoom, `${baked.width}×${baked.height}px · ${bakeMs.toFixed(0)} ms`),
        ]),
        section('Map bake · 1× pixel view', [figure(baked, 1, 'native resolution')]),
        section('Far background', [
            figure(
                theme.farBackground(hashString(theme.id)),
                state.zoom,
                'parallax layer behind the arena',
            ),
        ]),
    )
    const chars = section('Characters and weapons', [])
    root.append(chars)
    await mountCharacters(chars.querySelector('.row') as HTMLElement)
    const pan = section('Pixel pan test', [])
    root.append(pan)
    mountPanTest(pan.querySelector('.row') as HTMLElement)
    document.body.dataset['ready'] = 'true'
}

function header() {
    const el = document.createElement('header')
    el.innerHTML = '<h1>SPRITE LAB</h1>'
    el.append(
        select(
            'theme',
            listThemes().map((t) => [t.id, t.name]),
            state.theme,
            (v) => (state.theme = v),
        ),
        select(
            'map',
            MAPS.map((m) => [m, m]),
            state.map,
            (v) => (state.map = v),
        ),
        select(
            'zoom',
            ['1', '2', '3', '4'].map((z) => [z, `${z}×`]),
            String(state.zoom),
            (v) => (state.zoom = Number(v)),
        ),
        seedInput(),
    )
    return el
}

function select(name: string, options: string[][], value: string, apply: (v: string) => void) {
    const label = document.createElement('label')
    label.textContent = name
    const el = document.createElement('select')
    for (const [id, text] of options) el.add(new Option(text, id, false, id === value))
    el.onchange = () => {
        const before = state.theme
        apply(el.value)
        if (state.theme !== before) {
            syncUrl()
            location.reload()
            return
        }
        render()
    }
    label.append(el)
    return label
}

function seedInput() {
    const label = document.createElement('label')
    label.textContent = 'seed'
    const input = document.createElement('input')
    input.value = state.seed
    input.placeholder = 'map name'
    input.size = 10
    input.onchange = () => {
        state.seed = input.value
        render()
    }
    const reroll = document.createElement('button')
    reroll.textContent = 'reroll'
    reroll.onclick = () => {
        state.seed = Math.random().toString(36).slice(2, 8)
        render()
    }
    label.append(input, reroll)
    return label
}

function section(title: string, children: HTMLElement[]) {
    const el = document.createElement('section')
    el.dataset['shot'] = title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const h = document.createElement('h2')
    h.textContent = title
    const row = document.createElement('div')
    row.className = 'row'
    row.append(...children)
    el.append(h, row)
    return el
}

function figure(buffer: PixelBuffer, zoom: number, caption: string) {
    const wrap = document.createElement('div')
    const canvas = document.createElement('canvas')
    canvas.className = 'px'
    canvas.width = buffer.width
    canvas.height = buffer.height
    canvas.style.width = `${buffer.width * zoom}px`
    canvas
        .getContext('2d')
        ?.putImageData(new ImageData(buffer.toRGBA(), buffer.width, buffer.height), 0, 0)
    const meta = document.createElement('div')
    meta.className = 'meta'
    meta.textContent = caption
    wrap.append(canvas, meta)
    return wrap
}

function parseMap(text: string): MapGrid {
    const lines = text.replaceAll('\r', '').split('\n')
    const rows = lines.length
    const cols = Math.max(...lines.map((l) => l.length))
    const at = (col: number, row: number) => {
        if (row < 0 || col < 0 || row >= rows || col >= cols) return 'neutral'
        return SOLID[lines[row]?.[col] ?? ' '] ?? null
    }
    return {
        cols,
        rows,
        tileW: TILE_W,
        tileH: TILE_H,
        solid: (c, r) => at(c, r) !== null,
        team: at,
    }
}

function syncUrl() {
    const p = new URLSearchParams({ theme: state.theme, map: state.map, zoom: String(state.zoom) })
    if (state.seed) p.set('seed', state.seed)
    history.replaceState(null, '', `?${p}`)
}
