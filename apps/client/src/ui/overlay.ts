import { Input, Sound } from '../core/helpers'
import { Match } from '../game/match'
import { activeTheme as theme } from '../themes/active'
import { MODE_NAMES, TEAM_COLORS, mountMatchHud } from './matchHud'
import { renderScreen, type MenuActions, type Screen } from './menu'

type Standing = {
    id: number
    name: string
    local: boolean
    team: number
    frags: number
    deaths: number
    rounds: number
}
type KillEvent = {
    victim: string
    attacker: string | null
    weapon: number | null
    localInvolved: boolean
}
const FEED_LIMIT = 5
const FEED_TTL_MS = 4500

const ui = {
    root: null as HTMLElement | null,
    feed: null as HTMLElement | null,
    board: null as HTMLElement | null,
    menu: null as HTMLElement | null,
    screen: 'hub' as Screen,
}

export function mountOverlay() {
    injectStyle()
    const root = el('div', 'ra-overlay')
    ui.root = root
    ui.feed = el('div', 'ra-feed')
    ui.board = el('div', 'ra-board ra-hidden')
    ui.menu = el('div', 'ra-menu ra-hidden')
    root.append(ui.feed, ui.board, ui.menu)
    document.body.append(root)
    mountMatchHud(root)

    Match.onKill((event: KillEvent) => pushFeed(event))
    Match.onChange(() => {
        if (!ui.board?.classList.contains('ra-hidden')) renderBoard()
        if (!ui.menu?.classList.contains('ra-hidden')) renderMenu()
    })

    let wasLocked = false
    document.addEventListener('pointerlockchange', () => {
        const locked = !!document.pointerLockElement
        if (wasLocked && !locked && !menuOpen()) openMenu()
        wasLocked = locked
    })
    document.addEventListener('keydown', (e) => {
        if (isTyping(e)) return
        if (e.key === 'Tab') {
            e.preventDefault()
            showBoard(true)
        } else if (e.key === 'Escape') {
            e.preventDefault()
            if (!menuOpen()) openMenu()
            else if (ui.screen !== 'hub') goTo('hub')
            else closeMenu()
        }
    })
    document.addEventListener('keyup', (e) => {
        if (e.key === 'Tab') showBoard(false)
    })
}

function pushFeed(event: KillEvent) {
    if (!ui.feed) return
    const row = el('div', `ra-kill${event.localInvolved ? ' ra-kill-local' : ''}`)
    if (event.attacker) {
        row.append(
            span(event.attacker, 'ra-name'),
            span(
                event.weapon === null ? '' : theme.weaponName(event.weapon),
                'ra-weapon',
                weaponColor(event.weapon),
            ),
            span(event.victim, 'ra-name'),
        )
    } else {
        row.append(span(event.victim, 'ra-name'), span('self-destructed', 'ra-weapon'))
    }
    ui.feed.prepend(row)
    while (ui.feed.children.length > FEED_LIMIT) ui.feed.lastElementChild?.remove()
    setTimeout(() => row.classList.add('ra-fade'), FEED_TTL_MS)
    setTimeout(() => row.remove(), FEED_TTL_MS + 600)
}

function matchLine() {
    const m = Match.state
    const parts = [MODE_NAMES[m.mode] ?? m.mode, m.phase]
    if (m.leftMs !== null) parts.push(clock(m.leftMs))
    if (m.fragLimit > 0) parts.push(`to ${m.fragLimit}`)
    return parts.join(' · ')
}

function clock(ms: number) {
    const total = Math.ceil(ms / 1000)
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function showBoard(visible: boolean) {
    if (!ui.board) return
    ui.board.classList.toggle('ra-hidden', !visible)
    if (visible) renderBoard()
}

function renderBoard() {
    if (!ui.board) return
    const rounds = Match.state.rules.rounds
    const rows = (Match.standings() as Standing[]).map((s, i) => {
        const tr = el('tr', s.local ? 'ra-me' : '')
        const name = td(s.name)
        if (s.team) name.style.color = TEAM_COLORS[s.team] ?? ''
        tr.append(td(String(i + 1)), name)
        if (rounds) tr.append(td(String(s.rounds)))
        tr.append(td(String(s.frags)), td(String(s.deaths)))
        return tr
    })
    const table = el('table')
    const head = el('tr')
    head.append(th('#'), th('Player'))
    if (rounds) head.append(th('Rounds'))
    head.append(th('Frags'), th('Deaths'))
    table.append(head, ...rows)
    ui.board.replaceChildren(heading('Scores'), span(matchLine(), 'ra-note'), table)
}

export function showMenu(screen: Screen = ui.screen) {
    ui.screen = screen
    if (menuOpen()) renderMenu()
    else openMenu()
}

export function refreshMenu() {
    if (menuOpen()) renderMenu()
}

function menuOpen() {
    return !!ui.menu && !ui.menu.classList.contains('ra-hidden')
}

function openMenu() {
    if (!ui.menu) return
    for (const key of [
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
    ] as const) {
        ;(Input as Record<string, unknown>)[key] = false
    }
    if (document.pointerLockElement) document.exitPointerLock()
    ui.menu.classList.remove('ra-hidden')
    Match.setPaused(!actions().isOnline())
    renderMenu()
}

function closeMenu() {
    ui.menu?.classList.add('ra-hidden')
    ui.screen = 'hub'
    Match.setPaused(false)
}

function renderMenu() {
    if (!ui.menu) return
    ui.menu.replaceChildren(
        renderScreen(ui.screen, {
            actions: actions(),
            close: closeMenu,
            go: goTo,
            rerender: renderMenu,
        }),
    )
}

function goTo(screen: Screen) {
    ui.screen = screen
    Sound.play('uiTick')
    renderMenu()
}

function actions(): MenuActions {
    return Match.actions as MenuActions
}

function weaponColor(weapon: number | null) {
    if (weapon === null) return undefined
    return hex(theme.fx.muzzle[weapon] ?? theme.ui.text)
}

function isTyping(e: KeyboardEvent) {
    const tag = (e.target as HTMLElement | null)?.tagName
    return tag === 'INPUT' || tag === 'TEXTAREA'
}

function el(tag: string, className = '') {
    const node = document.createElement(tag)
    if (className) node.className = className
    return node
}

function span(text: string, className = '', color?: string) {
    const node = el('span', className)
    node.textContent = text
    if (color) node.style.color = color
    return node
}

function td(text: string) {
    const node = el('td')
    node.textContent = text
    return node
}

function th(text: string) {
    const node = el('th')
    node.textContent = text
    return node
}

function heading(text: string, tag = 'h2') {
    const node = el(tag)
    node.textContent = text
    return node
}

function hex(color: number) {
    return `#${color.toString(16).padStart(6, '0')}`
}

function rgba(color: number, alpha: number) {
    return `rgba(${(color >> 16) & 255},${(color >> 8) & 255},${color & 255},${alpha})`
}

function injectStyle() {
    const t = theme.ui
    const style = document.createElement('style')
    style.textContent = `
.ra-overlay { position: fixed; inset: 0; pointer-events: none; font-family: ${t.font}; color: ${hex(t.text)}; z-index: 20; }
.ra-hidden { display: none !important; }
.ra-feed { position: absolute; top: 16px; right: 20px; display: flex; flex-direction: column; gap: 6px; align-items: flex-end; }
.ra-kill { display: flex; gap: 10px; align-items: baseline; padding: 6px 12px; border-radius: 8px; background: ${rgba(t.panel, 0.78)}; border: 1px solid ${rgba(t.panelEdge, 0.15)}; font-size: 15px; font-weight: 600; transition: opacity .6s; }
.ra-kill-local { border-color: ${rgba(t.accent, 0.7)}; }
.ra-kill .ra-weapon { font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: ${hex(t.dim)}; }
.ra-fade { opacity: 0; }
.ra-board { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); min-width: 380px; padding: 18px 22px; border-radius: 14px; background: ${rgba(t.panel, 0.92)}; border: 1px solid ${rgba(t.panelEdge, 0.25)}; box-shadow: 0 20px 60px rgba(0,0,0,.5); }
.ra-board table { width: 100%; border-collapse: collapse; font-size: 17px; }
.ra-board th { text-align: left; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: ${hex(t.dim)}; padding: 6px 8px; }
.ra-board td { padding: 7px 8px; border-top: 1px solid ${rgba(t.panelEdge, 0.08)}; font-weight: 600; }
.ra-board tr.ra-me td { color: ${hex(t.accent)}; }
.ra-overlay h2 { margin: 0 0 14px; font-size: 14px; letter-spacing: 4px; text-transform: uppercase; color: ${hex(t.accent)}; }
.ra-overlay h3 { margin: 22px 0 10px; font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: ${hex(t.dim)}; }
.ra-menu { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(3,5,9,.55); backdrop-filter: blur(3px); pointer-events: auto; }
.ra-panel { width: 360px; max-height: calc(100vh - 32px); overflow-y: auto; box-sizing: border-box; padding: 26px 28px; border-radius: 16px; background: ${rgba(t.panel, 0.94)}; border: 1px solid ${rgba(t.panelEdge, 0.25)}; box-shadow: 0 24px 80px rgba(0,0,0,.6); }
.ra-panel button { font: inherit; font-weight: 700; color: ${hex(t.text)}; background: ${rgba(t.panelEdge, 0.08)}; border: 1px solid ${rgba(t.panelEdge, 0.25)}; border-radius: 10px; padding: 10px 14px; cursor: pointer; width: 100%; margin-top: 8px; font-size: 15px; letter-spacing: 1px; }
.ra-panel button:hover { background: ${rgba(t.panelEdge, 0.18)}; }
.ra-panel button.ra-primary { background: ${hex(t.accent)}; color: ${hex(t.panel)}; border-color: transparent; }
.ra-panel button.ra-small, .ra-panel button.ra-chip { width: auto; margin: 0; padding: 6px 12px; }
.ra-panel .ra-input { font: inherit; color: ${hex(t.text)}; background: ${rgba(t.panelEdge, 0.08)}; border: 1px solid ${rgba(t.panelEdge, 0.25)}; border-radius: 10px; padding: 8px 10px; flex: 1; min-width: 0; }
.ra-panel .ra-link { width: 100%; box-sizing: border-box; margin-top: 8px; font-size: 13px; }
.ra-panel .ra-status { display: block; margin-top: 4px; }
.ra-panel .ra-note { display: block; margin-top: 4px; font-size: 12px; opacity: 0.7; }
.ra-panel button.ra-on { border-color: ${hex(t.accent)}; color: ${hex(t.accent)}; }
.ra-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 14px; }
.ra-stack .ra-label { flex-basis: 100%; }
.ra-label { flex: 1; font-size: 13px; letter-spacing: 2px; text-transform: uppercase; color: ${hex(t.dim)}; }
.ra-value { min-width: 24px; text-align: center; font-size: 18px; font-weight: 700; }
.ra-controls { display: grid; gap: 6px; }
.ra-control { display: flex; justify-content: space-between; font-size: 14px; }
.ra-keys { font-weight: 700; color: ${hex(t.text)}; }
.ra-what { color: ${hex(t.dim)}; }
.ra-panel.ra-wide { width: 620px; }
.ra-brand { font-size: 24px; font-weight: 700; letter-spacing: 5px; white-space: nowrap; text-transform: uppercase; color: ${hex(t.text)}; }
.ra-recipe { display: block; margin: 4px 0 14px; font-size: 13px; letter-spacing: 1px; color: ${hex(t.dim)}; }
.ra-tiles { display: grid; gap: 10px; margin-top: 14px; }
.ra-panel button.ra-tile { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; margin: 0; padding: 14px 16px; text-align: left; }
.ra-panel button.ra-tile-main { border-color: ${rgba(t.accent, 0.6)}; }
.ra-tile-name { font-size: 18px; letter-spacing: 1px; }
.ra-tile-sub, .ra-card-blurb { font-size: 13px; font-weight: 600; color: ${hex(t.dim)}; letter-spacing: 0; }
.ra-header { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
.ra-header h2 { margin: 0; }
.ra-panel button.ra-back { width: auto; margin: 0; padding: 4px 10px; font-size: 13px; }
.ra-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ra-maps { grid-template-columns: repeat(2, 1fr); }
.ra-panel button.ra-card { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; margin: 0; padding: 10px 12px; text-align: left; min-height: 92px; }
.ra-panel button.ra-card.ra-on { background: ${rgba(t.accent, 0.12)}; }
.ra-card-name { font-size: 15px; }
.ra-card-meta { margin-top: auto; font-size: 12px; letter-spacing: 1px; color: ${hex(t.accent)}; }
.ra-panel button.ra-map { display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto 1fr; column-gap: 12px; min-height: 0; align-items: start; }
.ra-thumb { grid-row: span 2; height: 84px; image-rendering: pixelated; border-radius: 4px; }
.ra-map .ra-card-meta { margin-top: 4px; }
.ra-linkbox { display: flex; gap: 8px; align-items: center; margin-top: 10px; }
.ra-linkbox .ra-link { margin: 0; flex: 1; }
.ra-players { display: grid; gap: 4px; }
.ra-player { display: flex; justify-content: space-between; padding: 6px 10px; border-radius: 8px; background: ${rgba(t.text, 0.04)}; font-weight: 600; }
.ra-player.ra-me .ra-player-name { color: ${hex(t.accent)}; }
.ra-player-ready { font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: ${hex(t.health)}; }
.ra-error { color: ${hex(t.danger)}; opacity: 1; }
@media (max-width: 700px) { .ra-panel.ra-wide { width: calc(100vw - 24px); } .ra-cards { grid-template-columns: repeat(2, 1fr); } }
`
    document.head.append(style)
}
