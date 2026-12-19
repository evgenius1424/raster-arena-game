import { Input } from '../core/helpers'
import { activeTheme as theme } from '../themes/active'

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
type Control = Toggle | Choice | Slider
export type DevSection = { title: string; visible?: () => boolean; controls: Control[] }

const REFRESH_MS = 400
const HELD_INPUTS = [
    'keyUp',
    'keyDown',
    'keyLeft',
    'keyRight',
    'aimUp',
    'aimDown',
    'lookLeft',
    'lookRight',
    'mouseDown',
    'fireKeyDown',
] as const

const panel = {
    root: null as HTMLElement | null,
    sections: [] as DevSection[],
    syncers: [] as (() => void)[],
    layout: '',
    timer: 0,
}

export function mountDevPanel(sections: DevSection[]) {
    injectStyle()
    panel.sections = sections
    panel.root = el('aside', 'ra-dev ra-dev-hidden')
    panel.root.addEventListener('mousedown', (e) => e.stopPropagation())
    panel.root.addEventListener('wheel', (e) => e.stopPropagation())
    panel.root.addEventListener('click', releaseFocus)
    panel.root.addEventListener('change', releaseFocus)
    document.body.append(panel.root)
    window.addEventListener('keydown', onKey, true)
}

export function devPanelOpen() {
    return !!panel.root && !panel.root.classList.contains('ra-dev-hidden')
}

function onKey(e: KeyboardEvent) {
    if (isBackquote(e) && !isTyping(e)) {
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) toggle()
    } else if (e.key === 'Escape' && devPanelOpen()) {
        e.preventDefault()
        e.stopPropagation()
        close()
    }
}

function toggle() {
    if (devPanelOpen()) close()
    else open()
}

function open() {
    if (!panel.root) return
    for (const key of HELD_INPUTS) (Input as Record<string, unknown>)[key] = false
    panel.root.classList.remove('ra-dev-hidden')
    if (document.pointerLockElement) document.exitPointerLock()
    render()
    panel.timer = window.setInterval(refresh, REFRESH_MS)
}

function close() {
    if (!panel.root) return
    panel.root.classList.add('ra-dev-hidden')
    window.clearInterval(panel.timer)
    releaseFocus()
    if (document.querySelector('.ra-menu:not(.ra-hidden)')) return
    const canvas = document.querySelector<HTMLCanvasElement>('#game canvas')
    const lock = canvas?.requestPointerLock() as Promise<void> | undefined
    lock?.catch?.(() => {})
}

function refresh() {
    if (layoutKey() !== panel.layout) render()
    else for (const sync of panel.syncers) sync()
}

function render() {
    if (!panel.root) return
    panel.syncers = []
    panel.layout = layoutKey()
    const head = el('header', 'ra-dev-head')
    head.append(title(), keyHint())
    const body = visibleSections().map(renderSection)
    panel.root.replaceChildren(head, ...body)
    refresh()
}

function renderSection(section: DevSection) {
    const box = el('section', 'ra-dev-section')
    box.append(text('h4', section.title))
    for (const control of section.controls) box.append(renderControl(control))
    return box
}

function renderControl(control: Control) {
    if (control.kind === 'toggle') return renderToggle(control)
    if (control.kind === 'choice') return renderChoice(control)
    return renderSlider(control)
}

function renderToggle(control: Toggle) {
    const row = el('button', 'ra-dev-row ra-dev-toggle')
    const label = el('span', 'ra-dev-label')
    label.append(text('span', control.label))
    if (control.hint) label.append(text('small', control.hint))
    row.append(label, el('span', 'ra-dev-switch'))
    row.addEventListener('click', () => {
        control.set(!control.get())
        sync()
    })
    const sync = () => row.setAttribute('aria-pressed', String(control.get()))
    panel.syncers.push(sync)
    return row
}

function renderChoice(control: Choice) {
    const row = el('div', 'ra-dev-row ra-dev-stack')
    const chips = el('div', 'ra-dev-chips')
    const buttons = control.options.map((option) => {
        const chip = text('button', option, 'ra-dev-chip')
        chip.addEventListener('click', () => {
            control.set(option)
            sync()
        })
        return chip
    })
    chips.append(...buttons)
    row.append(text('span', control.label, 'ra-dev-label'), chips)
    const sync = () => {
        const current = control.get()
        for (const chip of buttons) chip.classList.toggle('ra-dev-on', chip.textContent === current)
    }
    panel.syncers.push(sync)
    return row
}

function renderSlider(control: Slider) {
    const row = el('label', 'ra-dev-row ra-dev-stack')
    const value = text('span', '', 'ra-dev-value')
    const input = el('input') as HTMLInputElement
    Object.assign(input, {
        type: 'range',
        min: String(control.min),
        max: String(control.max),
        step: String(control.step),
    })
    const top = el('span', 'ra-dev-split')
    top.append(text('span', control.label, 'ra-dev-label'), value)
    row.append(top, input)
    input.addEventListener('input', () => {
        control.set(Number(input.value))
        value.textContent = format(control.get(), control.step)
    })
    const sync = () => {
        if (document.activeElement !== input) input.value = String(control.get())
        value.textContent = format(control.get(), control.step)
    }
    panel.syncers.push(sync)
    return row
}

function visibleSections() {
    return panel.sections.filter((s) => !s.visible || s.visible())
}

function layoutKey() {
    return visibleSections()
        .map((s) => s.title)
        .join('|')
}

function releaseFocus() {
    const active = document.activeElement as HTMLElement | null
    if (active && panel.root?.contains(active)) active.blur()
}

function title() {
    const node = el('span', 'ra-dev-title')
    node.append(text('span', '~/', 'ra-dev-prompt'), document.createTextNode('dev'), el('i'))
    return node
}

function keyHint() {
    const hint = el('span', 'ra-dev-hint')
    hint.append(text('kbd', '`'), document.createTextNode(' to close'))
    return hint
}

function format(value: number, step: number) {
    const digits = step < 1 ? Math.max(0, -Math.floor(Math.log10(step))) : 0
    return value.toFixed(digits)
}

function isBackquote(e: KeyboardEvent) {
    return e.code === 'Backquote' || e.key === '`' || e.key === '~'
}

function isTyping(e: KeyboardEvent) {
    const target = e.target as HTMLInputElement | null
    if (target?.tagName === 'TEXTAREA') return true
    return target?.tagName === 'INPUT' && target.type !== 'range'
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
    style.textContent = devStyle(theme.ui)
    document.head.append(style)
}

function hex(color: number) {
    return `#${color.toString(16).padStart(6, '0')}`
}

function rgba(color: number, alpha: number) {
    return `rgba(${(color >> 16) & 255},${(color >> 8) & 255},${color & 255},${alpha})`
}

const devStyle = (t: typeof theme.ui) => `
.ra-dev {
  --d-bg: ${rgba(t.panel, 0.9)}; --d-line: rgba(255, 255, 255, 0.08); --d-line-hi: rgba(255, 255, 255, 0.26);
  --d-fill: rgba(255, 255, 255, 0.04); --d-fill-hi: rgba(255, 255, 255, 0.09); --d-text: ${hex(t.text)}; --d-dim: ${hex(t.dim)};
  --d-on: ${hex(t.accent)}; --d-on-soft: ${rgba(t.accent, 0.2)}; --d-mono: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  position: fixed; top: 12px; right: 12px; z-index: 40; width: 292px; max-height: calc(100vh - 24px); overflow-y: auto;
  box-sizing: border-box; padding: 14px 16px 6px; border-radius: 12px; background: var(--d-bg); border: 1px solid var(--d-line);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.5), inset 0 2px 0 ${rgba(t.panelEdge, 0.55)}; backdrop-filter: blur(8px);
  font: 600 14px/1.3 ${t.font}; color: var(--d-text);
  -webkit-font-smoothing: antialiased; font-variant-numeric: tabular-nums; scrollbar-width: thin; scrollbar-color: var(--d-line-hi) transparent;
  animation: ra-dev-in .14s ease-out;
}
.ra-dev, .ra-dev * { cursor: default !important; box-sizing: border-box; }
.ra-dev-hidden { display: none; }
@keyframes ra-dev-in { from { opacity: 0; transform: translateY(-6px); } }
.ra-dev-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px; }
.ra-dev-title { font: 600 13px var(--d-mono); letter-spacing: 0.5px; }
.ra-dev-prompt { color: var(--d-on); }
.ra-dev-title i { display: inline-block; width: 7px; height: 13px; margin-left: 3px; vertical-align: -2px; background: var(--d-on); animation: ra-dev-blink 1.1s steps(1) infinite; }
@keyframes ra-dev-blink { 50% { opacity: 0; } }
.ra-dev-hint { font: 11.5px var(--d-mono); color: var(--d-dim); }
.ra-dev kbd { font: inherit; font-weight: 700; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--d-line-hi); color: var(--d-text); }
.ra-dev-section { padding: 10px 0 6px; border-top: 1px solid var(--d-line); margin-top: 8px; }
.ra-dev-section:first-of-type { border-top: 0; margin-top: 0; }
.ra-dev h4 { margin: 0 0 6px; font: 600 10.5px var(--d-mono); letter-spacing: 2px; text-transform: uppercase; color: var(--d-dim); }
.ra-dev-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; padding: 6px 0; }
.ra-dev-stack { flex-direction: column; align-items: stretch; gap: 6px; }
.ra-dev-split { display: flex; justify-content: space-between; align-items: baseline; }
.ra-dev-label { display: flex; flex-direction: column; gap: 1px; text-align: left; font-weight: 500; }
.ra-dev-label small { font-size: 11px; color: var(--d-dim); font-weight: 400; }
.ra-dev-value { font: 600 12.5px var(--d-mono); color: var(--d-on); }
.ra-dev button { font: inherit; color: var(--d-text); outline: none; }
.ra-dev-toggle { background: none; border: 0; border-radius: 6px; }
.ra-dev-switch { flex: none; position: relative; width: 32px; height: 18px; border-radius: 9px; background: var(--d-fill-hi); border: 1px solid var(--d-line-hi); transition: background .12s, border-color .12s; }
.ra-dev-switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: var(--d-dim); transition: transform .12s, background .12s; }
.ra-dev-toggle[aria-pressed='true'] .ra-dev-switch { background: var(--d-on-soft); border-color: var(--d-on); }
.ra-dev-toggle[aria-pressed='true'] .ra-dev-switch::after { transform: translateX(14px); background: var(--d-on); }
.ra-dev-chips { display: flex; gap: 4px; }
.ra-dev-chip { flex: 1; padding: 5px 0; border-radius: 6px; background: var(--d-fill); border: 1px solid var(--d-line); font-size: 12.5px; font-weight: 600; text-transform: capitalize; transition: background .12s, border-color .12s; }
.ra-dev-chip:hover { background: var(--d-fill-hi); border-color: var(--d-line-hi); }
.ra-dev-chip.ra-dev-on { background: var(--d-on-soft); color: var(--d-on); border-color: var(--d-on); }
.ra-dev input[type='range'] { width: 100%; margin: 0; accent-color: var(--d-on); }
`
