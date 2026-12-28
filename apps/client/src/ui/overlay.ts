import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { resetInput } from '../core/input'
import { Settings } from '../core/settings'
import { Match } from '../game/match'
import { peekNameTags } from '../render/nameTags'
import { getTheme } from '../themes'
import { activeTheme as theme, onThemeChange } from '../themes/active'
import { TEAM_COLORS, TEAM_NAMES, mountMatchHud } from './matchHud'
import { modeOf } from './menu/catalog'
import { Shell } from './menu/Shell'
import { stepTheme } from './menu/rows'
import { menu, refresh, toast } from './menu/store'
import type { MenuActions } from './menu/types'
import { isKey, isTyping } from './keys'
import { FULLSCREEN_KEY, toggleFullscreen, watchFullscreen } from './fullscreen'
import { themedStyle } from './themedStyle'
import './menu/title.css'
import './menu/menu.css'
import { isTouch } from './device'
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
const THEME_KEY = 't'
const MENU_KEY = 'k'
const NAMES_KEY = 'n'
const SCORE_BAR_KEY = 'h'
const TAP_MS = 250
const FEED_LIMIT = 5
const FEED_TTL_MS = 4500

let namesHeldSince = 0

const ui = {
    root: null as HTMLElement | null,
    feed: null as HTMLElement | null,
    board: null as HTMLElement | null,
}

export function mountOverlay() {
    themedStyle(overlayStyle)
    const root = el('div', 'ra-overlay')
    ui.root = root
    ui.feed = el('div', 'ra-feed')
    ui.board = el('div', 'ra-board ra-hidden')
    const shell = el('div', 'menu-root')
    root.append(ui.feed, ui.board, shell)
    document.body.append(root)
    document.body.classList.toggle('ra-demo', actions().isDemo())
    createRoot(shell).render(
        createElement(Shell, {
            actions: actions(),
            open: openMenu,
            close: closeMenu,
            play: resumeMatch,
        }),
    )
    watchFullscreen(refresh)
    onThemeChange(refresh)
    mountMatchHud(root)

    Match.onKill((event: KillEvent) => pushFeed(event))
    Match.onChange(() => {
        if (!ui.board?.classList.contains('ra-hidden')) renderBoard()
        refresh()
    })

    let wasLocked = false
    document.addEventListener('pointerlockchange', () => {
        const locked = !!document.pointerLockElement
        if (wasLocked && !locked && !menu.open && !devPanelOpen()) openMenu()
        wasLocked = locked
    })
    window.addEventListener(
        'keydown',
        (e) => {
            if (!isKey(e, MENU_KEY) || !(e.metaKey || e.ctrlKey)) return
            e.preventDefault()
            e.stopImmediatePropagation()
            if (e.repeat) return
            if (menu.open) closeMenu()
            else openMenu()
        },
        true,
    )
    document.addEventListener('keydown', (e) => {
        if (isTyping(e)) return
        if (isKey(e, FULLSCREEN_KEY) && !e.repeat && !e.metaKey && !e.ctrlKey) {
            void toggleFullscreen()
        } else if (isKey(e, THEME_KEY) && !e.repeat && !e.metaKey && !e.ctrlKey) {
            stepTheme(actions(), 1)
            if (!actions().isDemo()) toast(getTheme(actions().wantedTheme()).name)
        } else if (isKey(e, NAMES_KEY) && !e.repeat && !e.metaKey && !e.ctrlKey) {
            if (!actions().isDemo()) holdNames()
        } else if (isKey(e, SCORE_BAR_KEY) && !e.repeat && !e.metaKey && !e.ctrlKey) {
            if (!actions().isDemo()) toggleScoreBar()
        } else if (e.key === 'Tab') {
            e.preventDefault()
            if (!actions().isDemo()) showBoard(true)
        } else if (e.key === 'Escape') {
            e.preventDefault()
            if (!menu.open) openMenu()
        }
    })
    document.getElementById('game')?.addEventListener('click', () => {
        if (!isTouch && actions().isDemo()) resumeMatch()
    })
    document.addEventListener('keyup', (e) => {
        if (e.key === 'Tab') showBoard(false)
        if (isKey(e, NAMES_KEY)) releaseNames()
    })
    window.addEventListener('blur', stopPeeking)
}

function holdNames() {
    namesHeldSince = performance.now()
    peekNameTags(true)
}

function releaseNames() {
    if (!namesHeldSince) return
    const tapped = performance.now() - namesHeldSince < TAP_MS
    stopPeeking()
    if (!tapped) return
    toast(Settings.setShowNames(!Settings.showNames) ? 'Names shown' : 'Names hidden')
}

function stopPeeking() {
    namesHeldSince = 0
    peekNameTags(false)
}

function toggleScoreBar() {
    const shown = Settings.setShowScoreBar(!Settings.showScoreBar)
    toast(shown ? 'Score bar shown' : 'Score bar hidden · H to show')
    refreshMenu()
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
    const parts = [modeOf(m.mode).name, m.phase]
    if (m.teams)
        parts.push(`${TEAM_NAMES[1]} ${m.teamScores[0]}, ${TEAM_NAMES[2]} ${m.teamScores[1]}`)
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

export function showMenu() {
    if (!menu.open) openMenu()
    else refresh()
}

export function refreshMenu() {
    if (menu.open) refresh()
}

function openMenu() {
    resetInput()
    menu.open = true
    if (document.pointerLockElement) document.exitPointerLock()
    showBoard(false)
    Match.setPaused(!actions().isOnline() && !actions().isDemo())
    refresh()
}

function closeMenu() {
    if (!actions().isDemo()) return resumeMatch()
    menu.open = false
    refresh()
}

export function resumeMatch() {
    resetInput()
    if (actions().isDemo()) ui.feed?.replaceChildren()
    actions().play()
    menu.open = false
    document.body.classList.remove('ra-demo')
    Match.setPaused(false)
    refresh()
    ;(document.activeElement as HTMLElement | null)?.blur()
    const canvas = document.querySelector<HTMLCanvasElement>('#game canvas')
    const lock = canvas?.requestPointerLock() as Promise<void> | undefined
    lock?.catch?.(() => {})
}

function actions(): MenuActions {
    return Match.actions as MenuActions
}

function weaponColor(weapon: number | null) {
    if (weapon === null) return undefined
    return hex(theme.fx.muzzle[weapon]?.color ?? theme.ui.text)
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

function overlayStyle() {
    const t = theme.ui
    return `
.ra-overlay { position: fixed; inset: 0; pointer-events: none; font-family: ${t.font}; color: ${hex(t.text)}; z-index: 20; }
.ra-hidden { display: none !important; }
.ra-feed { position: absolute; top: 16px; right: 20px; display: flex; flex-direction: column; gap: 6px; align-items: flex-end; }
.ra-kill { display: flex; gap: 10px; align-items: baseline; padding: 6px 12px; border-radius: 8px; background: ${rgba(t.panel, 0.78)}; border: 1px solid ${rgba(t.panelEdge, 0.15)}; font-size: 15px; font-weight: 600; transition: opacity .6s; }
.ra-kill-local { border-color: ${rgba(t.accent, 0.7)}; }
.ra-kill .ra-weapon { font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: ${hex(t.dim)}; }
.ra-fade { opacity: 0; }
${BOARD_STYLE}
`
}

const BOARD_STYLE = `
.ra-board {
  --ra-bg: rgba(17, 18, 21, 0.94); --ra-line: rgba(255, 255, 255, 0.08); --ra-fill-hi: rgba(255, 255, 255, 0.09); --ra-text: #ededf0; --ra-dim: #8e929b;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: var(--ra-text);
  -webkit-font-smoothing: antialiased; font-variant-numeric: tabular-nums;
}
.ra-board h2 { margin: 0 0 14px; font-size: 13px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; }
.ra-board { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); min-width: 400px; padding: 20px 24px; border-radius: 14px; background: var(--ra-bg); border: 1px solid var(--ra-line); box-shadow: 0 30px 90px rgba(0, 0, 0, 0.55); backdrop-filter: blur(10px); }
.ra-board .ra-note { display: block; margin-bottom: 10px; font-size: 12.5px; color: var(--ra-dim); }
.ra-board table { width: 100%; border-collapse: collapse; font-size: 16px; }
.ra-board th { text-align: left; font-size: 11px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; color: var(--ra-dim); padding: 6px 8px; }
.ra-board td { padding: 8px; border-top: 1px solid var(--ra-line); font-weight: 600; }
.ra-board tr.ra-me td { background: var(--ra-fill-hi); }
`
