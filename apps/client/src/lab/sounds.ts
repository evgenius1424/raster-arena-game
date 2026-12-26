import { BUSES, SOUND_META, type Bus } from '../audio/catalog'
import { createEngine, type Engine } from '../audio/engine'
import { countWalls, type Point, type SoundGrid } from '../audio/spatial'
import { SAMPLE_RATE, renderPreset } from '../audio/synth'
import { SOUND_IDS, type MapGrid, type SoundId, type ThemePack } from '../themes'

const W = 150
const H = 40
const RATINGS_KEY = 'sound-ratings'
const PAD_SCALE = 1.5

type Rating = 'keep' | 'redo'

export function soundBoard(theme: ThemePack): HTMLElement[] {
    const engine = createEngine(theme)
    const ratings = readRatings(theme.id)
    const groups = (Object.keys(BUSES) as Bus[]).map((bus) => {
        const ids = SOUND_IDS.filter((id) => SOUND_META[id].bus === bus)
        const el = document.createElement('div')
        el.className = 'sound-group'
        const title = document.createElement('h3')
        title.textContent = bus
        const row = document.createElement('div')
        row.className = 'row'
        row.append(...ids.map((id) => card(id, theme, engine, ratings)))
        el.append(title, row)
        return el
    })
    return [toolbar(theme, ratings), ambienceButton(engine), ...groups]
}

export function spatialPad(theme: ThemePack, grid: MapGrid): HTMLElement {
    const engine = createEngine(theme)
    const soundGrid: SoundGrid = grid
    engine.setGrid(soundGrid)
    const worldW = grid.cols * grid.tileW
    const worldH = grid.rows * grid.tileH
    const state = {
        listener: { x: worldW * 0.25, y: worldH * 0.5 } as Point,
        source: { x: worldW * 0.75, y: worldH * 0.5 } as Point,
        id: 'rocketFly' as SoundId,
        looping: false,
    }
    engine.setListener(state.listener)

    const wrap = document.createElement('div')
    wrap.className = 'pad'
    const canvas = document.createElement('canvas')
    canvas.width = worldW * PAD_SCALE
    canvas.height = worldH * PAD_SCALE
    canvas.className = 'px'
    const side = document.createElement('div')
    side.className = 'pad-side'
    const picker = document.createElement('select')
    for (const id of SOUND_IDS) {
        if (SOUND_META[id].centred) continue
        picker.add(new Option(id, id, false, id === state.id))
    }
    const loopButton = button('loop at source', () => {
        engine.unlock()
        state.looping = !state.looping
        loopButton.textContent = state.looping ? 'stop loop' : 'loop at source'
    })
    picker.onchange = () => (state.id = picker.value as SoundId)
    const readout = document.createElement('pre')
    readout.className = 'readout'
    const help = document.createElement('div')
    help.className = 'meta'
    help.textContent = 'click: place source and play · shift-click: move listener · use headphones'
    side.append(picker, loopButton, readout, help)
    wrap.append(canvas, side)

    canvas.oncontextmenu = (e) => e.preventDefault()
    canvas.onpointerdown = (e) => {
        engine.unlock()
        const rect = canvas.getBoundingClientRect()
        const at = {
            x: ((e.clientX - rect.left) / rect.width) * worldW,
            y: ((e.clientY - rect.top) / rect.height) * worldH,
        }
        if (e.shiftKey || e.button === 2) {
            state.listener = at
            engine.setListener(at)
        } else {
            state.source = at
            if (!state.looping) engine.play(state.id, { at })
        }
    }

    const tick = () => {
        if (state.looping) {
            const loopId = theme.sound[state.id].loop ? state.id : 'rocketFly'
            engine.loop(loopId, 0, state.source)
        }
        engine.sweep()
        engine.update()
        draw(canvas, grid, state.listener, state.source)
        readout.textContent = describe(engine, soundGrid, state.listener, state.source, state.id)
        if (wrap.isConnected) requestAnimationFrame(tick)
        else engine.stopAll()
    }
    requestAnimationFrame(tick)
    return wrap
}

function ambienceButton(engine: Engine) {
    let playing = false
    const el = button('▶ ambience', () => {
        engine.unlock()
        playing = !playing
        el.textContent = playing ? '■ ambience' : '▶ ambience'
        if (playing) tick()
        else engine.stopAll()
    })
    const tick = () => {
        if (!playing) return
        if (!el.isConnected) return engine.stopAll()
        engine.playAmbience()
        requestAnimationFrame(tick)
    }
    return el
}

function card(id: SoundId, theme: ThemePack, engine: Engine, ratings: Record<string, Rating>) {
    const el = document.createElement('div')
    el.className = 'sound'
    el.dataset['rating'] = ratings[id] ?? ''
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const name = document.createElement('span')
    name.textContent = id
    const meta = SOUND_META[id]
    const looped = !!theme.sound[id].loop
    let variant = 0
    const playButton = button(looped ? '▶ loop' : '▶ play', () => {
        engine.unlock()
        if (looped) {
            engine.stopLoop(id)
            engine.loop(id)
            window.setTimeout(() => engine.stopLoop(id), 2500)
            return
        }
        variant = (variant + 1) % meta.variants
        engine.play(id, { centred: true, owner: variant })
    })
    const controls = document.createElement('div')
    controls.className = 'controls'
    controls.append(playButton)
    for (const value of ['keep', 'redo'] as Rating[]) {
        const b = button(value, () => {
            if (ratings[id] === value) delete ratings[id]
            else ratings[id] = value
            el.dataset['rating'] = ratings[id] ?? ''
            saveRatings(theme.id, ratings)
        })
        b.className = `rate ${value}`
        controls.append(b)
    }
    el.append(canvas, name, controls)
    whenIdle(() => {
        const data = renderPreset(theme.sound[id])
        drawWave(canvas, data)
        canvas.title = `${(data.length / SAMPLE_RATE).toFixed(2)} s · reach ${meta.reach} · ${meta.variants} variants`
    })
    return el
}

function toolbar(theme: ThemePack, ratings: Record<string, Rating>) {
    const el = document.createElement('div')
    el.className = 'toolbar'
    const note = document.createElement('span')
    note.className = 'meta'
    note.textContent = 'Each press cycles the variants. Mark keep or redo, then export.'
    el.append(
        button('export ratings', () => {
            const keep = SOUND_IDS.filter((id) => ratings[id] === 'keep')
            const redo = SOUND_IDS.filter((id) => ratings[id] === 'redo')
            const text = JSON.stringify({ theme: theme.id, keep, redo }, null, 2)
            void navigator.clipboard?.writeText(text)
            const blob = new Blob([text], { type: 'application/json' })
            const a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = `sound-ratings-${theme.id}.json`
            a.click()
        }),
        note,
    )
    return el
}

function describe(engine: Engine, grid: SoundGrid, listener: Point, source: Point, id: SoundId) {
    const meta = SOUND_META[id]
    const p = engine.placementOf(source, meta.reach)
    if (!p) return ''
    const direct = Math.hypot(source.x - listener.x, source.y - listener.y) / 32
    const db = p.gain > 0 ? (20 * Math.log10(p.gain)).toFixed(1) : '-inf'
    return [
        `sound    ${id} (${meta.bus}, reach ${meta.reach})`,
        `direct   ${direct.toFixed(1)} units`,
        `heard    ${p.distance.toFixed(1)} units${p.distance > direct + 0.5 ? ' (around walls)' : ''}`,
        `walls    ${countWalls(grid, listener, source)}`,
        `gain     ${db} dB`,
        `pan      ${p.pan.toFixed(2)}`,
        `lowpass  ${Math.round(p.cutoff)} Hz`,
        `reverb   ${(p.wet * 100).toFixed(0)}%`,
        `voices   ${engine.voiceCount()}`,
    ].join('\n')
}

function draw(canvas: HTMLCanvasElement, grid: MapGrid, listener: Point, source: Point) {
    const g = canvas.getContext('2d') as CanvasRenderingContext2D
    g.setTransform(PAD_SCALE, 0, 0, PAD_SCALE, 0, 0)
    g.fillStyle = '#0d111b'
    g.fillRect(0, 0, grid.cols * grid.tileW, grid.rows * grid.tileH)
    g.fillStyle = '#2b3550'
    for (let r = 0; r < grid.rows; r++)
        for (let c = 0; c < grid.cols; c++)
            if (grid.solid(c, r)) g.fillRect(c * grid.tileW, r * grid.tileH, grid.tileW, grid.tileH)
    g.strokeStyle = 'rgba(255,255,255,0.18)'
    g.setLineDash([4, 4])
    g.beginPath()
    g.moveTo(listener.x, listener.y)
    g.lineTo(source.x, source.y)
    g.stroke()
    g.setLineDash([])
    dot(g, listener, '#7ab8ff')
    dot(g, source, '#ffb347')
}

function dot(g: CanvasRenderingContext2D, p: Point, color: string) {
    g.fillStyle = color
    g.beginPath()
    g.arc(p.x, p.y, 6, 0, Math.PI * 2)
    g.fill()
}

function drawWave(canvas: HTMLCanvasElement, data: Float32Array) {
    const dpr = devicePixelRatio || 1
    canvas.width = W * dpr
    canvas.height = H * dpr
    canvas.style.width = `${W}px`
    const g = canvas.getContext('2d') as CanvasRenderingContext2D
    g.scale(dpr, dpr)
    g.fillStyle = '#7ab8ff'
    const span = Math.max(1, Math.ceil(data.length / W))
    for (let x = 0; x < W; x++) {
        let peak = 0
        for (let i = x * span; i < Math.min(data.length, (x + 1) * span); i++)
            peak = Math.max(peak, Math.abs(data[i]!))
        const h = Math.max(0.5, peak * (H - 4))
        g.fillRect(x, H / 2 - h / 2, 1, h)
    }
}

function button(text: string, onClick: () => void) {
    const b = document.createElement('button')
    b.textContent = text
    b.onclick = onClick
    return b
}

const queue: (() => void)[] = []

function whenIdle(fn: () => void) {
    queue.push(fn)
    if (queue.length === 1) window.setTimeout(drain, 0)
}

function drain() {
    queue.shift()?.()
    if (queue.length) window.setTimeout(drain, 0)
}

function readRatings(themeId: string): Record<string, Rating> {
    try {
        return JSON.parse(localStorage.getItem(RATINGS_KEY) ?? '{}')[themeId] ?? {}
    } catch {
        return {}
    }
}

function saveRatings(themeId: string, ratings: Record<string, Rating>) {
    let all: Record<string, Record<string, Rating>> = {}
    try {
        all = JSON.parse(localStorage.getItem(RATINGS_KEY) ?? '{}')
    } catch {}
    all[themeId] = ratings
    localStorage.setItem(RATINGS_KEY, JSON.stringify(all))
}
