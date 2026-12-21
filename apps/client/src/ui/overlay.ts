import launcherStyle from './launcher.css?inline'
import { resetInput, Sound } from '../core/helpers'
import { Match } from '../game/match'
import { activeTheme as theme } from '../themes/active'
import { MODE_NAMES, TEAM_COLORS, mountMatchHud } from './matchHud'
import { markStarted, renderScreen, type MenuActions, type Screen } from './menu'
import { focusOnHover, handleMenuKey, rememberFocus, restoreFocus } from './menuNav'
import { FULLSCREEN_KEY, toggleFullscreen, watchFullscreen } from './fullscreen'
import { devPanelOpen } from './devPanel'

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
    ui.menu.addEventListener('mousedown', (e) => e.stopPropagation())
    focusOnHover(ui.menu)
    watchFullscreen(() => refreshMenu())
    mountMatchHud(root)

    Match.onKill((event: KillEvent) => pushFeed(event))
    Match.onChange(() => {
        if (!ui.board?.classList.contains('ra-hidden')) renderBoard()
        if (!ui.menu?.classList.contains('ra-hidden')) renderMenu()
    })

    let wasLocked = false
    document.addEventListener('pointerlockchange', () => {
        const locked = !!document.pointerLockElement
        if (wasLocked && !locked && !menuOpen() && !devPanelOpen()) openMenu()
        wasLocked = locked
    })
    window.addEventListener(
        'keydown',
        (e) => {
            if (menuOpen() && ui.menu) handleMenuKey(ui.menu, e, back)
        },
        true,
    )
    document.addEventListener('keydown', (e) => {
        if (isTyping(e)) return
        if (e.key.toLowerCase() === FULLSCREEN_KEY && !e.repeat && !e.metaKey && !e.ctrlKey) {
            void toggleFullscreen()
        } else if (e.key === 'Tab') {
            e.preventDefault()
            showBoard(true)
        } else if (e.key === 'Escape') {
            e.preventDefault()
            if (!menuOpen()) openMenu()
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
    if (menuOpen()) renderMenu(true)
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
    resetInput()
    if (document.pointerLockElement) document.exitPointerLock()
    ui.menu.classList.remove('ra-hidden')
    Match.setPaused(!actions().isOnline())
    renderMenu(true)
}

function closeMenu() {
    markStarted()
    Sound.unlock()
    resetInput()
    ui.menu?.classList.add('ra-hidden')
    ui.screen = 'hub'
    Match.setPaused(false)
    ;(document.activeElement as HTMLElement | null)?.blur()
    const canvas = document.querySelector<HTMLCanvasElement>('#game canvas')
    const lock = canvas?.requestPointerLock() as Promise<void> | undefined
    lock?.catch?.(() => {})
}

function back() {
    if (ui.screen !== 'hub') goTo('hub')
    else closeMenu()
}

function renderMenu(force = false) {
    if (!ui.menu) return
    const memory = rememberFocus(ui.menu, ui.menu.dataset.screen ?? '')
    if (
        !force &&
        ui.screen === 'hub' &&
        ui.menu.querySelector<HTMLInputElement>('.ra-search')?.value
    )
        return
    if (!force && document.activeElement instanceof HTMLInputElement && memory) return
    const panel = renderScreen(ui.screen, {
        actions: actions(),
        close: closeMenu,
        go: goTo,
        rerender: () => renderMenu(true),
    })
    const scroll = memory?.screen === ui.screen ? ui.menu.firstElementChild?.scrollTop : 0
    panel.append(navHint())
    ui.menu.replaceChildren(panel)
    ui.menu.dataset.screen = ui.screen
    panel.scrollTop = scroll ?? 0
    restoreFocus(ui.menu, ui.screen, memory)
}

function panelShortcut() {
    return ui.screen === 'hub'
        ? [['/', 'search']]
        : (ui.screen === 'practice' || ui.screen === 'friends') && !actions().room()
          ? [['⌘/Ctrl ↵', 'confirm']]
          : []
}
function navHint() {
    const hint = el('div', 'ra-navhint')
    for (const [keys, what] of [
        ['↑ ↓ ← →', 'move'],
        ['Enter', 'select'],
        ['Esc', ui.screen === 'hub' ? 'resume' : 'back'],
        ...panelShortcut(),
    ]) {
        const item = el('span')
        item.append(span(keys, 'ra-kbd'), document.createTextNode(` ${what}`))
        hint.append(item)
    }
    return hint
}

function goTo(screen: Screen) {
    const from = ui.screen
    ui.screen = screen
    Sound.play('uiTick')
    renderMenu(true)
    if (screen === 'hub' && from !== 'hub') focusTile(from)
}

function focusTile(screen: Screen) {
    ui.menu?.querySelector<HTMLElement>(`[data-screen="${screen}"]`)?.focus()
}

function actions(): MenuActions {
    return Match.actions as MenuActions
}

function weaponColor(weapon: number | null) {
    if (weapon === null) return undefined
    return hex(theme.fx.muzzle[weapon]?.color ?? theme.ui.text)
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
${MENU_STYLE}
${launcherStyle}
`
    document.head.append(style)
}

const MENU_STYLE = `
.ra-menu, .ra-board {
  --ra-bg: rgba(17, 18, 21, 0.94); --ra-line: rgba(255, 255, 255, 0.08); --ra-line-hi: rgba(255, 255, 255, 0.32);
  --ra-fill: rgba(255, 255, 255, 0.035); --ra-fill-hi: rgba(255, 255, 255, 0.09); --ra-sel: rgba(255, 255, 255, 0.13);
  --ra-text: #ededf0; --ra-dim: #8e929b; --ra-faint: #5f636b; --ra-ink: #0e0f11; --ra-good: #7fd99a; --ra-bad: #ff8a80;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--ra-text);
  -webkit-font-smoothing: antialiased; font-variant-numeric: tabular-nums;
}
.ra-menu {cursor:auto} .ra-menu button{cursor:pointer} .ra-menu input{cursor:text}
.ra-menu { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(6, 7, 9, 0.62); backdrop-filter: blur(10px) saturate(0.5); pointer-events: auto; animation: ra-fade-in .14s ease-out; }
.ra-panel { width: 400px; max-height: calc(100vh - 32px); overflow-y: auto; box-sizing: border-box; padding: 28px 30px 18px; border-radius: 14px; background: var(--ra-bg); border: 1px solid var(--ra-line); box-shadow: 0 30px 90px rgba(0, 0, 0, 0.55); scrollbar-width: thin; scrollbar-color: var(--ra-line-hi) transparent; }
.ra-panel.ra-wide { width: 640px; }
.ra-menu h2, .ra-board h2 { margin: 0 0 14px; font-size: 13px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; color: var(--ra-text); }
.ra-menu h3 { margin: 24px 0 10px; font-size: 11px; font-weight: 600; letter-spacing: 2.5px; text-transform: uppercase; color: var(--ra-dim); }
.ra-panel button { font: inherit; font-size: 15px; font-weight: 600; color: var(--ra-text); background: var(--ra-fill); border: 1px solid var(--ra-line); border-radius: 9px; padding: 11px 14px; width: 100%; margin-top: 8px; transition: background .12s, border-color .12s, transform .12s; outline: none; }
.ra-panel button:hover, .ra-panel button:focus { background: var(--ra-fill-hi); border-color: var(--ra-line-hi); }
.ra-panel button:focus { box-shadow: 0 0 0 2px var(--ra-ink), 0 0 0 4px var(--ra-text); }
.ra-panel button:active { transform: scale(0.985); }
.ra-panel button:disabled { opacity: 0.4; }
.ra-panel button.ra-primary { background: var(--ra-text); color: var(--ra-ink); border-color: transparent; font-weight: 700; }
.ra-panel button.ra-primary:hover, .ra-panel button.ra-primary:focus { background: #fff; }
.ra-panel button.ra-on { background: var(--ra-sel); border-color: var(--ra-text); }
.ra-panel button.ra-small, .ra-panel button.ra-chip { width: auto; margin: 0; padding: 7px 13px; font-size: 14px; }
.ra-panel button.ra-small { min-width: 36px; }
.ra-panel .ra-input { font: inherit; font-size: 15px; color: var(--ra-text); background: var(--ra-fill); border: 1px solid var(--ra-line); border-radius: 9px; padding: 9px 11px; flex: 1; min-width: 0; outline: none; }
.ra-panel .ra-input:focus { border-color: var(--ra-line-hi); background: var(--ra-fill-hi); }
.ra-panel .ra-link { width: 100%; box-sizing: border-box; margin-top: 8px; font-size: 13px; }
.ra-panel .ra-status { display: block; margin-top: 6px; font-weight: 600; }
.ra-panel .ra-note { display: block; margin-top: 6px; font-size: 12.5px; color: var(--ra-dim); line-height: 1.45; }
.ra-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 16px; }
.ra-stack .ra-label { flex-basis: 100%; }
.ra-label { flex: 1; font-size: 11px; font-weight: 600; letter-spacing: 2.5px; text-transform: uppercase; color: var(--ra-dim); }
.ra-value.ra-fill { min-width: 84px; font-size: 15px; }
.ra-value { min-width: 44px; text-align: center; font-size: 17px; font-weight: 700; }
.ra-controls { display: grid; gap: 2px; }
.ra-control { display: flex; justify-content: space-between; font-size: 13.5px; padding: 6px 0; border-top: 1px solid var(--ra-line); }
.ra-control:first-child { border-top: 0; }
.ra-keys { font-weight: 600; color: var(--ra-text); }
.ra-what { color: var(--ra-dim); }
.ra-brand { font-size: 22px; font-weight: 800; letter-spacing: 7px; white-space: nowrap; text-transform: uppercase; color: var(--ra-text); }
.ra-recipe { display: block; margin: 6px 0 18px; font-size: 13px; color: var(--ra-dim); }
.ra-tiles { display: grid; gap: 8px; margin-top: 10px; }
.ra-panel button.ra-tile { display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto; column-gap: 12px; margin: 0; padding: 13px 16px; text-align: left; }
.ra-panel button.ra-tile::after { content: '›'; grid-row: 1 / span 2; grid-column: 2; align-self: center; font-size: 22px; color: var(--ra-faint); transition: transform .12s, color .12s; }
.ra-panel button.ra-tile:hover::after, .ra-panel button.ra-tile:focus::after { color: var(--ra-text); transform: translateX(2px); }
.ra-tile-name { font-size: 16px; font-weight: 700; }
.ra-tile-sub, .ra-card-blurb { font-size: 12.5px; font-weight: 500; color: var(--ra-dim); line-height: 1.4; }
.ra-header { display: flex; align-items: center; gap: 14px; margin-bottom: 8px; }
.ra-header h2 { margin: 0; }
.ra-panel button.ra-back { width: auto; margin: 0; padding: 5px 11px; font-size: 13px; color: var(--ra-dim); }
.ra-panel button.ra-back:hover, .ra-panel button.ra-back:focus { color: var(--ra-text); }
.ra-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ra-maps { grid-template-columns: repeat(2, 1fr); }
.ra-panel button.ra-card { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 4px; margin: 0; padding: 12px 13px; text-align: left; min-height: 96px; }
.ra-panel button.ra-card.ra-on::before { content: ''; position: absolute; top: 12px; right: 12px; width: 8px; height: 8px; border-radius: 50%; background: var(--ra-text); }
.ra-card-name { font-size: 14.5px; font-weight: 700; }
.ra-card-meta { margin-top: auto; font-size: 11.5px; font-weight: 600; letter-spacing: 0.5px; color: var(--ra-text); opacity: 0.75; }
.ra-panel button.ra-map { display: grid; grid-template-columns: auto 1fr; grid-template-rows: auto 1fr; column-gap: 12px; min-height: 0; align-items: start; }
.ra-thumb { grid-row: span 2; height: 84px; image-rendering: pixelated; border-radius: 4px; filter: grayscale(1) contrast(1.1); opacity: 0.85; }
.ra-on .ra-thumb, .ra-map:focus .ra-thumb, .ra-map:hover .ra-thumb { filter: none; opacity: 1; }
.ra-map .ra-card-meta { margin-top: 4px; }
.ra-linkbox { display: flex; gap: 8px; align-items: center; margin-top: 10px; }
.ra-linkbox .ra-link { margin: 0; flex: 1; }
.ra-players { display: grid; gap: 4px; }
.ra-player { display: flex; justify-content: space-between; padding: 8px 11px; border-radius: 8px; background: var(--ra-fill); font-weight: 600; }
.ra-player.ra-me .ra-player-name::after { content: ' (you)'; color: var(--ra-dim); font-weight: 500; }
.ra-player-ready { font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: var(--ra-good); }
.ra-error { color: var(--ra-bad) !important; }
.ra-navhint { display: flex; flex-wrap: wrap; gap: 6px 12px; justify-content: center; margin: 22px -30px 0; padding: 12px 16px 0; border-top: 1px solid var(--ra-line); font-size: 11.5px; color: var(--ra-faint); }
.ra-kbd { display: inline-block; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--ra-line-hi); color: var(--ra-dim); font-size: 11px; font-weight: 600; }
.ra-board { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); min-width: 400px; padding: 20px 24px; border-radius: 14px; background: var(--ra-bg); border: 1px solid var(--ra-line); box-shadow: 0 30px 90px rgba(0, 0, 0, 0.55); backdrop-filter: blur(10px); }
.ra-board .ra-note { display: block; margin-bottom: 10px; font-size: 12.5px; color: var(--ra-dim); }
.ra-board table { width: 100%; border-collapse: collapse; font-size: 16px; }
.ra-board th { text-align: left; font-size: 11px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; color: var(--ra-dim); padding: 6px 8px; }
.ra-board td { padding: 8px; border-top: 1px solid var(--ra-line); font-weight: 600; }
.ra-board tr.ra-me td { background: var(--ra-fill-hi); }
@keyframes ra-fade-in { from { opacity: 0; } }
@media (max-width: 700px) { .ra-panel.ra-wide { width: calc(100vw - 24px); } .ra-cards { grid-template-columns: repeat(2, 1fr); } }
@media (prefers-reduced-motion: reduce) { .ra-menu { animation: none; } .ra-panel button { transition: none; } }
`
