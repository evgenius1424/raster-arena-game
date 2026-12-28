import { localStore } from '../core/storage'
import { isTyping } from './keys'

type Toggle = {
    kind: 'toggle'
    label: string
    hint?: string
    get: () => boolean
    set: (value: boolean) => void
}
type Choice = {
    kind: 'choice'
    label: string
    options: string[]
    get: () => string
    set: (value: string) => void
}
type Slider = {
    kind: 'slider'
    label: string
    min: number
    max: number
    step: number
    get: () => number
    set: (value: number) => void
}
export type Control = Toggle | Choice | Slider
type Row = { control: Control; node: HTMLElement; sync: () => void }
export type DevSection = { title: string; visible?: () => boolean; controls: Control[] }

const REFRESH_MS = 400
const OPEN_CODES = new Set(['Backquote', 'IntlBackslash'])
const OPEN_KEYS = new Set(['`', '~', '^', '°', '§', '±'])
const SELECTED_KEY = 'dev.row'
const MAX_INLINE_OPTIONS = 4

const panel = {
    root: null as HTMLElement | null,
    sections: [] as DevSection[],
    rows: [] as Row[],
    selected: Number(localStore.getItem(SELECTED_KEY)) || 0,
    layout: '',
    timer: 0,
}

export function mountDevPanel(sections: DevSection[]) {
    injectStyle()
    panel.sections = sections
    panel.root = el('aside', 'ra-dev ra-dev-hidden')
    document.body.append(panel.root)
    window.addEventListener('keydown', onKey, true)
}

export function devPanelOpen() {
    return !!panel.root && !panel.root.classList.contains('ra-dev-hidden')
}

function onKey(e: KeyboardEvent) {
    if (isOpenKey(e) && !isTyping(e)) {
        swallow(e)
        if (!e.repeat) toggle()
        return
    }
    if (!devPanelOpen()) return
    if (e.key === 'Escape') {
        swallow(e)
        close()
    } else if (e.key === 'ArrowUp') {
        swallow(e)
        select(panel.selected - 1)
    } else if (e.key === 'ArrowDown') {
        swallow(e)
        select(panel.selected + 1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Enter') {
        swallow(e)
        adjust(e.key === 'ArrowLeft' ? -1 : 1, e.shiftKey)
    }
}

function toggle() {
    if (devPanelOpen()) close()
    else open()
}

function open() {
    if (!panel.root) return
    panel.root.classList.remove('ra-dev-hidden')
    render()
    panel.timer = window.setInterval(refresh, REFRESH_MS)
}

function close() {
    panel.root?.classList.add('ra-dev-hidden')
    window.clearInterval(panel.timer)
}

function select(index: number) {
    const count = panel.rows.length
    if (!count) return
    panel.selected = (index + count) % count
    localStore.setItem(SELECTED_KEY, String(panel.selected))
    panel.rows.forEach((row, i) => row.node.classList.toggle('ra-dev-sel', i === panel.selected))
    panel.rows[panel.selected].node.scrollIntoView({ block: 'nearest' })
}

function adjust(direction: number, coarse: boolean) {
    const row = panel.rows[panel.selected]
    if (!row) return
    const control = row.control
    if (control.kind === 'toggle') {
        control.set(!control.get())
    } else if (control.kind === 'choice') {
        const at = control.options.indexOf(control.get())
        const count = control.options.length
        control.set(control.options[(at + direction + count) % count])
    } else {
        const step = control.step * (coarse ? 10 : 1)
        const next = Math.min(control.max, Math.max(control.min, control.get() + direction * step))
        control.set(Number(next.toFixed(6)))
    }
    row.sync()
}

function refresh() {
    if (layoutKey() !== panel.layout) render()
    else for (const row of panel.rows) row.sync()
}

function render() {
    if (!panel.root) return
    panel.rows = []
    panel.layout = layoutKey()
    const head = el('header', 'ra-dev-head')
    head.append(title())
    const body = visibleSections().map(renderSection)
    panel.root.replaceChildren(head, ...body, footer())
    for (const row of panel.rows) row.sync()
    select(Math.min(panel.selected, panel.rows.length - 1))
}

function renderSection(section: DevSection) {
    const box = el('section', 'ra-dev-section')
    box.append(text('h4', section.title))
    for (const control of section.controls) box.append(renderRow(control))
    return box
}

function renderRow(control: Control) {
    const node = el('div', 'ra-dev-row')
    const label = el('span', 'ra-dev-label')
    label.append(text('span', control.label))
    if (control.kind === 'toggle' && control.hint) label.append(text('small', control.hint))
    const value = el('span', 'ra-dev-value')
    node.append(label, value)
    const sync = syncer(control, node, value)
    panel.rows.push({ control, node, sync })
    return node
}

function syncer(control: Control, node: HTMLElement, value: HTMLElement) {
    if (control.kind === 'toggle') {
        value.append(el('span', 'ra-dev-switch'))
        return () => node.classList.toggle('ra-dev-on', control.get())
    }
    if (control.kind === 'choice') {
        const chips = control.options.map((option) => text('span', option, 'ra-dev-chip'))
        value.append(...chips)
        node.classList.toggle('ra-dev-stacked', chips.length > MAX_INLINE_OPTIONS)
        return () => {
            const current = control.get()
            for (const chip of chips)
                chip.classList.toggle('ra-dev-pick', chip.textContent === current)
        }
    }
    const number = text('span', '', 'ra-dev-number')
    const track = el('span', 'ra-dev-track')
    const fill = el('span', 'ra-dev-fill')
    track.append(fill)
    value.append(track, number)
    return () => {
        const current = control.get()
        fill.style.width = `${((current - control.min) / (control.max - control.min)) * 100}%`
        number.textContent = format(current, control.step)
    }
}

function visibleSections() {
    return panel.sections.filter((s) => !s.visible || s.visible())
}

function layoutKey() {
    return visibleSections()
        .map((s) => s.title)
        .join('|')
}

function title() {
    const node = el('span', 'ra-dev-title')
    node.append(document.createTextNode('~/dev'), el('i'))
    return node
}

function footer() {
    const node = el('footer', 'ra-dev-foot')
    for (const [keys, what] of [
        ['↑↓', 'select'],
        ['←→', 'change'],
        ['⇧', '×10'],
        ['Esc', 'close'],
    ]) {
        const item = el('span')
        item.append(text('kbd', keys), document.createTextNode(` ${what}`))
        node.append(item)
    }
    return node
}

function format(value: number, step: number) {
    const digits = step < 1 ? Math.max(0, -Math.floor(Math.log10(step))) : 0
    return value.toFixed(digits)
}

function isOpenKey(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return false
    return OPEN_CODES.has(e.code) || OPEN_KEYS.has(e.key)
}

function swallow(e: KeyboardEvent) {
    e.preventDefault()
    e.stopImmediatePropagation()
}

function el(tag: string, className = '') {
    const node = document.createElement(tag)
    if (className) node.className = className
    return node
}

function text(tag: string, content: string, className = '') {
    const node = el(tag, className)
    node.textContent = content
    return node
}

function injectStyle() {
    const style = document.createElement('style')
    style.textContent = DEV_STYLE
    document.head.append(style)
}

const DEV_STYLE = `
.ra-dev {
  --d-bg: rgba(17, 18, 21, 0.9); --d-line: rgba(255, 255, 255, 0.08); --d-line-hi: rgba(255, 255, 255, 0.3);
  --d-fill: rgba(255, 255, 255, 0.05); --d-sel: rgba(255, 255, 255, 0.09); --d-text: #ededf0; --d-dim: #8e929b; --d-faint: #5f636b;
  --d-mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  position: fixed; top: 12px; right: 12px; z-index: 40; width: 300px; max-height: calc(100vh - 24px); overflow-y: auto;
  box-sizing: border-box; padding: 14px 10px 10px; border-radius: 12px; background: var(--d-bg); border: 1px solid var(--d-line);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.5); backdrop-filter: blur(10px) saturate(0.6); pointer-events: none;
  font: 500 13px/1.3 Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--d-text);
  -webkit-font-smoothing: antialiased; font-variant-numeric: tabular-nums; scrollbar-width: none;
  animation: ra-dev-in .14s ease-out;
}
.ra-dev, .ra-dev * { cursor: none !important; box-sizing: border-box; }
.ra-dev-hidden { display: none; }
@keyframes ra-dev-in { from { opacity: 0; transform: translateY(-6px); } }
@keyframes ra-dev-blink { 50% { opacity: 0; } }
.ra-dev-head { padding: 0 8px 6px; }
.ra-dev-title { font: 600 13px var(--d-mono); letter-spacing: 0.5px; }
.ra-dev-title i { display: inline-block; width: 7px; height: 13px; margin-left: 3px; vertical-align: -2px; background: var(--d-text); animation: ra-dev-blink 1.1s steps(1) infinite; }
.ra-dev-section { padding-top: 8px; margin-top: 6px; border-top: 1px solid var(--d-line); }
.ra-dev h4 { margin: 0 8px 4px; font: 600 10px var(--d-mono); letter-spacing: 2px; text-transform: uppercase; color: var(--d-dim); }
.ra-dev-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 34px; padding: 5px 8px; border-radius: 7px; border: 1px solid transparent; transition: background .1s, border-color .1s; }
.ra-dev-row.ra-dev-sel { background: var(--d-sel); border-color: var(--d-line-hi); }
.ra-dev-stacked { flex-direction: column; align-items: stretch; gap: 6px; }
.ra-dev-stacked .ra-dev-value { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
.ra-dev-stacked .ra-dev-chip { text-align: center; }
.ra-dev-label { display: flex; flex-direction: column; gap: 1px; }
.ra-dev-label small { font-size: 11px; font-weight: 400; color: var(--d-dim); }
.ra-dev-value { display: flex; align-items: center; gap: 6px; flex: none; }
.ra-dev-switch { position: relative; width: 30px; height: 17px; border-radius: 9px; background: var(--d-fill); border: 1px solid var(--d-line-hi); transition: background .12s; }
.ra-dev-switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 11px; height: 11px; border-radius: 50%; background: var(--d-dim); transition: transform .12s, background .12s; }
.ra-dev-on .ra-dev-switch { background: var(--d-text); border-color: var(--d-text); }
.ra-dev-on .ra-dev-switch::after { transform: translateX(13px); background: #0e0f11; }
.ra-dev-chip { padding: 2px 7px; border-radius: 5px; font-size: 12px; color: var(--d-faint); text-transform: capitalize; }
.ra-dev-chip.ra-dev-pick { background: var(--d-text); color: #0e0f11; font-weight: 600; }
.ra-dev-track { position: relative; width: 84px; height: 4px; border-radius: 2px; background: var(--d-fill); overflow: hidden; }
.ra-dev-fill { position: absolute; inset: 0 auto 0 0; background: var(--d-text); }
.ra-dev-number { min-width: 40px; text-align: right; font: 600 12px var(--d-mono); }
.ra-dev-foot { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 10px; padding: 8px 8px 0; border-top: 1px solid var(--d-line); font-size: 11px; color: var(--d-dim); }
.ra-dev kbd { font: 600 10.5px var(--d-mono); padding: 1px 5px; border-radius: 4px; border: 1px solid var(--d-line-hi); color: var(--d-text); }
`
