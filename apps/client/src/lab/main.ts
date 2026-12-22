import './lab.css'
import { hashString } from '../core/random'
import { getTheme, listThemes, type ItemId, type MapGrid, type ProjectileKind } from '../themes'
import { mountCharacters } from './characters'
import { lookSheet } from './looks'
import { SCENES, sceneFrame } from './scenes'
import { soundBoard, spatialPad } from './sounds'
import { timeControls } from './time'

const TILE_W = 32
const TILE_H = 16
const MAPS = ['crucible', 'spire', 'bornagain', 'facecontrol', 'overlook', 'caldera']
const ITEMS: ItemId[] = [
    'health5',
    'health25',
    'health50',
    'health100',
    'armor50',
    'armor100',
    'boost',
]
const PROJECTILES: ProjectileKind[] = ['rocket', 'plasma', 'grenade', 'bfg']
const SOLID: Record<string, 'neutral' | 'red' | 'blue'> = {
    '0': 'neutral',
    '1': 'red',
    '2': 'blue',
}

const params = new URLSearchParams(location.search)
const state = {
    theme: params.get('theme') ?? 'foundry',
    map: params.get('map') ?? 'crucible',
    seed: params.get('seed') ?? '',
    zoom: Number(params.get('zoom') ?? 3),
    look: params.get('look') ?? '0',
    weapon: params.get('weapon') ?? '1',
    direction: params.get('direction') ?? '1',
    pose: params.get('pose') ?? 'standing',
    scene: params.get('scene') ?? '',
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

    if (state.scene) root.append(sceneFrame(state))

    root.append(section('Looks', await lookSheet()))
    const chars = section('Characters and weapons', [])
    root.append(chars)
    await mountCharacters(chars.querySelector('.row') as HTMLElement)

    root.append(
        section(
            'Items',
            ITEMS.map((id) => figure(copy(theme.item(id, 6).canvas), 1, id)),
        ),
        section(
            'Projectiles',
            PROJECTILES.map((kind) => figure(copy(theme.projectile(kind, 6).canvas), 1, kind)),
        ),
        section('Sounds', soundBoard(theme)),
        section('Spatial audio', [spatialPad(theme, grid)]),
    )

    const started = performance.now()
    const baked = theme.bakeMap(grid, seed, state.zoom)
    const bakeMs = performance.now() - started
    const w = baked.width / state.zoom
    const h = baked.height / state.zoom
    const bg = theme.background(w, h, state.zoom)
    root.append(
        section(`Map bake · ${state.map}`, [
            figure(baked, 1, `${w}×${h} world · density ${state.zoom} · ${bakeMs.toFixed(0)} ms`),
        ]),
        section('Backdrop', [figure(bg, 1, 'screen backdrop behind the arena')]),
    )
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
            'density',
            ['1', '2', '3', '4'].map((z) => [z, `${z}×`]),
            String(state.zoom),
            (v) => (state.zoom = Number(v)),
        ),
        seedInput(),
        select('scene', SCENES, state.scene, (v) => (state.scene = v)),
        timeControls(),
    )
    if (state.scene === 'death')
        el.append(
            select(
                'look',
                ['0', '1', '2', '3'].map((v) => [v, String(+v + 1)]),
                state.look,
                (v) => (state.look = v),
            ),
            select(
                'weapon',
                [
                    ['1', 'Bullet'],
                    ['5', 'Rail'],
                    ['4', 'Rocket'],
                ],
                state.weapon,
                (v) => (state.weapon = v),
            ),
            select(
                'direction',
                [
                    ['1', 'Right'],
                    ['-1', 'Left'],
                ],
                state.direction,
                (v) => (state.direction = v),
            ),
            select(
                'pose',
                ['standing', 'edge', 'air', 'corner', 'ceiling', 'crouch', 'fight'].map((v) => [
                    v,
                    v,
                ]),
                state.pose,
                (v) => (state.pose = v),
            ),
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

function figure(canvas: HTMLCanvasElement, zoom: number, caption: string) {
    const wrap = document.createElement('div')
    canvas.style.width = `${(canvas.width * zoom) / devicePixelRatio}px`
    const meta = document.createElement('div')
    meta.className = 'meta'
    meta.textContent = caption
    wrap.append(canvas, meta)
    return wrap
}

function copy(source: HTMLCanvasElement) {
    const canvas = document.createElement('canvas')
    canvas.width = source.width
    canvas.height = source.height
    canvas.getContext('2d')?.drawImage(source, 0, 0)
    return canvas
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
    if (state.scene === 'death')
        for (const key of ['look', 'weapon', 'direction', 'pose'] as const) p.set(key, state[key])
    if (state.scene) p.set('scene', state.scene)
    history.replaceState(null, '', `?${p}`)
}
