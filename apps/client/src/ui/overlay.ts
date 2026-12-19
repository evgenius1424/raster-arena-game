import { Input, Sound } from '../core/helpers'
import { Match } from '../game/match'
import { activeTheme as theme } from '../themes/active'
import { listThemes } from '../themes'
import { MODE_NAMES, TEAM_COLORS, mountMatchHud } from './matchHud'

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
type RoomInfo = {
    role: 'host' | 'guest'
    code: string
    link: string
    status: 'connecting' | 'hosting' | 'joined' | 'failed' | 'closed'
    error?: string
    players: number | null
    online: boolean
    route?: 'direct' | 'relayed' | null
    pingMs: number | null
}
type Actions = {
    setBots(count: number): void
    setMode(mode: string): void
    loadMap(name: string): Promise<boolean>
    restartMatch(): void
    isOnline(): boolean
    room(): RoomInfo | null
    hostGame(): void
    leaveGame(): void
    playerName(): string
    savePlayerName(name: string): void
}

const MAPS = ['crucible', 'spire']
const LOCAL_MODES = ['practice', 'ffa', 'duel', 'team', 'lance', 'arena']
const FEED_LIMIT = 5
const FEED_TTL_MS = 4500
const CONTROLS: [string, string][] = [
    ['W A S D', 'move, jump, crouch'],
    ['Mouse or ↑ ↓', 'aim'],
    ['← →', 'look left or right'],
    ['Click or Space', 'fire'],
    ['1 – 9 or wheel', 'switch weapon'],
    ['Tab', 'scores'],
    ['Esc', 'menu'],
]

const ui = {
    root: null as HTMLElement | null,
    feed: null as HTMLElement | null,
    board: null as HTMLElement | null,
    menu: null as HTMLElement | null,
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
            if (menuOpen()) closeMenu()
            else openMenu()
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

export function showMenu() {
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
    Match.setPaused(false)
}

function renderMenu() {
    if (!ui.menu) return
    const a = actions()
    const online = a.isOnline()
    const bots = (Match.standings() as Standing[]).filter((s) => !s.local).length
    const currentMap = new URLSearchParams(location.search).get('mapfile') ?? 'crucible'

    const panel = el('div', 'ra-panel')
    const resume = button('Resume', () => closeMenu(), 'ra-primary')
    panel.append(heading(online ? 'Menu' : 'Paused'), resume, friendsSection(a))

    if (!online) {
        const botRow = row('Bots')
        botRow.append(
            button('−', () => a.setBots(bots - 1), 'ra-small'),
            span(String(bots), 'ra-value'),
            button('+', () => a.setBots(bots + 1), 'ra-small'),
        )
        const modeRow = row('Mode')
        for (const id of LOCAL_MODES) {
            const name = MODE_NAMES[id] ?? id
            modeRow.append(
                button(
                    name,
                    () => {
                        a.setMode(id)
                        renderMenu()
                    },
                    id === Match.state.mode ? 'ra-chip ra-on' : 'ra-chip',
                ),
            )
        }
        const mapRow = row('Map')
        for (const name of MAPS) {
            mapRow.append(
                button(
                    name,
                    () => void a.loadMap(name).then(renderMenu),
                    name === currentMap ? 'ra-chip ra-on' : 'ra-chip',
                ),
            )
        }
        const themeRow = row('Theme', 'ra-row ra-stack')
        for (const t of listThemes()) {
            themeRow.append(
                button(
                    t.name,
                    () => switchTheme(t.id),
                    t.id === theme.id ? 'ra-chip ra-on' : 'ra-chip',
                ),
            )
        }
        panel.append(
            modeRow,
            botRow,
            mapRow,
            themeRow,
            button('Restart match', () => {
                a.restartMatch()
                closeMenu()
            }),
        )
    }

    const volume = Math.round(Sound.getVolume() * 100)
    const volumeRow = row('Volume')
    volumeRow.append(
        button('−', () => setVolume(-0.1), 'ra-small'),
        span(`${volume}%`, 'ra-value'),
        button('+', () => setVolume(0.1), 'ra-small'),
    )
    panel.append(volumeRow)

    const controls = el('div', 'ra-controls')
    for (const [keys, what] of CONTROLS) {
        const line = el('div', 'ra-control')
        line.append(span(keys, 'ra-keys'), span(what, 'ra-what'))
        controls.append(line)
    }
    panel.append(heading('Controls', 'h3'), controls)
    ui.menu.replaceChildren(panel)
}

function friendsSection(a: Actions) {
    const section = el('div', 'ra-friends')
    const room = a.room()
    const nameRow = row('Name')
    const nameInput = el('input', 'ra-input') as HTMLInputElement
    nameInput.value = a.playerName()
    nameInput.maxLength = 24
    nameInput.addEventListener('change', () => a.savePlayerName(nameInput.value))
    nameRow.append(nameInput)

    if (!room) {
        section.append(
            heading('Play with friends', 'h3'),
            nameRow,
            button('Host a match and get a link', () => a.hostGame()),
        )
        return section
    }

    section.append(heading('Friends match', 'h3'), span(roomStatus(room), 'ra-status'))
    if (!room.online) {
        section.append(span('Test mode: the link only works in this browser.', 'ra-note'))
    }
    if (room.status === 'hosting') {
        section.append(span('Your browser runs this match. Keep this tab open.', 'ra-note'))
    }
    if (room.status === 'hosting' || room.status === 'joined') {
        const linkInput = el('input', 'ra-input ra-link') as HTMLInputElement
        linkInput.readOnly = true
        linkInput.value = room.link
        linkInput.addEventListener('focus', () => linkInput.select())
        const copy = button('Copy invite link', () => {
            void copyText(room.link, linkInput).then(() => {
                copy.textContent = 'Copied'
                setTimeout(() => (copy.textContent = 'Copy invite link'), 1500)
            })
        })
        section.append(linkInput, copy)
    }
    section.append(button(room.role === 'host' ? 'End match' : 'Leave match', () => a.leaveGame()))
    return section
}

function roomStatus(room: RoomInfo) {
    switch (room.status) {
        case 'connecting':
            return room.role === 'host' ? 'Starting…' : 'Joining…'
        case 'hosting':
            return `You are hosting · ${room.players ?? 1} in match`
        case 'joined':
            return [
                'Connected to the host',
                room.route,
                room.pingMs === null ? null : `${room.pingMs} ms`,
            ]
                .filter(Boolean)
                .join(' · ')
        case 'failed':
            return `Could not connect: ${room.error ?? 'unknown error'}`
        case 'closed':
            return 'The host ended the match.'
    }
}

async function copyText(text: string, input: HTMLInputElement) {
    try {
        await navigator.clipboard.writeText(text)
    } catch {
        input.select()
        document.execCommand('copy')
    }
}

function switchTheme(id: string) {
    if (id === theme.id) return
    const params = new URLSearchParams(location.search)
    params.set('theme', id)
    location.search = params.toString()
}

function setVolume(delta: number) {
    Sound.setVolume(Sound.getVolume() + delta)
    Sound.play('uiTick')
    renderMenu()
}

function actions(): Actions {
    return Match.actions as Actions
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

function row(label: string, className = 'ra-row') {
    const node = el('div', className)
    node.append(span(label, 'ra-label'))
    return node
}

function button(text: string, onClick: () => void, className = '') {
    const node = el('button', className) as HTMLButtonElement
    node.textContent = text
    node.addEventListener('click', (e) => {
        e.stopPropagation()
        onClick()
    })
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
`
    document.head.append(style)
}
