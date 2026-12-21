import { Settings, Sound } from '../core/helpers'
import { PickupSwitch } from '../game/weaponChoice'
import { Match } from '../game/match'
import { activeTheme as theme } from '../themes/active'
import { listThemes } from '../themes'
import { MODE_NAMES, TEAM_COLORS } from './matchHud'
import {
    chooseTransport,
    lastProbe,
    probeServer,
    saveTransportPreference,
    transportPreference,
} from '../net/lobby'
import { isFullscreen, toggleFullscreen } from './fullscreen'
import { copyText } from './clipboard'
import crucibleMap from '/maps/crucible.txt?raw'
import spireMap from '/maps/spire.txt?raw'

export type Screen = 'hub' | 'practice' | 'friends' | 'settings'

export type RoomInfo = {
    role: 'host' | 'guest' | 'member'
    via: 'server' | 'p2p'
    notice?: string | null
    code: string
    link: string
    created?: boolean
    status: 'connecting' | 'hosting' | 'joined' | 'failed' | 'closed'
    error?: string
    players: number | null
    online: boolean
    route?: 'direct' | 'relayed' | 'server' | null
    pingMs: number | null
}

export type MenuActions = {
    botCount(): number
    setBots(count: number): void
    setMode(mode: string): void
    loadMap(name: string): Promise<boolean>
    restartMatch(): void
    isOnline(): boolean
    room(): RoomInfo | null
    hostGame(recipe: { mode: string; map: string }): Promise<void>
    leaveGame(): void
    botFill(): number
    setBotFill(target: number): void
    playerName(): string
    savePlayerName(name: string): void
    currentMap(): string
}

export type MenuContext = {
    actions: MenuActions
    close(): void
    go(screen: Screen): void
    rerender(): void
}

export const MODES = [
    { id: 'ffa', blurb: 'Everyone for themselves. Most frags wins.' },
    { id: 'lance', blurb: 'Lance only, one hit kills, no pickups.' },
    { id: 'team', blurb: 'Red against blue. Team frags add up.' },
    { id: 'duel', blurb: 'One on one. Ten minutes, no frag limit.' },
    { id: 'arena', blurb: 'Full loadout, one life a round. First to 5.' },
    { id: 'practice', blurb: 'No clock. Warm up against bots.' },
]
export const MAPS = [
    { id: 'crucible', name: 'Crucible', size: '2–6 players' },
    { id: 'spire', name: 'Spire', size: '2–8 players' },
]

const LENGTHS: Record<string, string> = {
    practice: 'No clock',
    ffa: '8 min · 25 frags',
    duel: '10 min',
    team: '10 min · 50 frags',
    lance: '5 min · 30 frags',
    arena: 'First to 5 rounds',
}
const CONTROLS: [string, string][] = [
    ['W A S D', 'move, jump, crouch'],
    ['Mouse or ↑ ↓', 'aim'],
    ['← →', 'look left or right'],
    ['Click or Space', 'fire'],
    ['Q  E', 'previous, next weapon'],
    ['- or /   right ⇧', 'same, by the arrows'],
    ['1 – 9 or wheel', 'pick weapon'],
    ['R', 'ready or rematch'],
    ['Tab', 'scores'],
    ['Esc', 'menu'],
    ['F', 'fullscreen'],
]
const PICKUP_CHOICES: [string, string][] = [
    [PickupSwitch.BETTER, 'If better'],
    [PickupSwitch.ALWAYS, 'Always'],
    [PickupSwitch.NEVER, 'Never'],
]
const thumbs = new Map<string, string>()
const mapSources: Record<string, string> = { crucible: crucibleMap, spire: spireMap }
const draft = { mode: '', map: '' }

export function renderScreen(screen: Screen, ctx: MenuContext) {
    switch (screen) {
        case 'practice':
            return practiceScreen(ctx)
        case 'friends':
            return friendsScreen(ctx)
        case 'settings':
            return settingsScreen(ctx)
        default:
            return hubScreen(ctx)
    }
}

let started = false

export function initialScreen(): Screen {
    const url = new URL(location.href)
    const screen = url.searchParams.get('setup')
    if (screen === 'friends' || screen === 'practice') {
        const mode = url.searchParams.get('pickMode')
        const map = url.searchParams.get('pickMap')
        if (MODES.some((m) => m.id === mode)) draft.mode = mode!
        if (MAPS.some((m) => m.id === map)) draft.map = map!
        for (const key of ['setup', 'pickMode', 'pickMap']) url.searchParams.delete(key)
        history.replaceState(history.state, '', url)
        return screen
    }
    return 'hub'
}

export function markStarted() {
    started = true
}

function themePicker(screen: Screen) {
    const group = el('div', 'ra-themes')
    for (const t of listThemes()) {
        const selected = t.id === theme.id
        const b = button(
            t.name,
            () => switchTheme(t.id, screen),
            'ra-theme ' + (selected ? 'ra-on' : ''),
        )
        b.setAttribute('aria-pressed', String(selected))
        b.title = selected ? 'Current theme' : 'Reload with ' + t.name
        group.append(b)
    }
    return group
}

function hubScreen(ctx: MenuContext) {
    const a = ctx.actions
    const room = a.room()
    const panel = el('div', 'ra-panel ra-hub')
    const search = document.createElement('input')
    search.type = 'search'
    search.className = 'ra-search'
    search.placeholder = 'Search modes, maps, bots, themes…'
    search.setAttribute('aria-label', 'Search commands')
    const results = el('div', 'ra-tiles')
    const themes = el('div', 'ra-theme-block')
    themes.append(heading('Theme', 'h3'), themePicker('hub'))
    panel.append(brand(), search, results, themes)
    function filter() {
        const q = search.value.trim().toLowerCase()
        results.replaceChildren()
        themes.hidden = !!q
        function add(
            label: string,
            detail: string,
            run: () => void,
            keywords = '',
            screen = '',
            extra = false,
        ) {
            const haystack = [label, keywords].join(' ').toLowerCase().replaceAll('-', ' ')
            if ((extra && !q) || !q.split(/[\s-]+/).every((word) => haystack.includes(word))) return
            const item = tile(label, detail, run, screen)
            if (label.toLowerCase() === q) results.prepend(item)
            else results.append(item)
        }
        add(started || room ? 'Resume' : 'Quick play', recipeLine(a), ctx.close, 'continue')
        add(
            'Local match',
            room
                ? 'Leave multiplayer to play locally'
                : a.botCount() + (a.botCount() === 1 ? ' bot' : ' bots') + ' · Choose mode and map',
            () => ctx.go('practice'),
            'new create solo practice bots',
            'practice',
        )
        add(
            room ? 'Match lobby' : 'Multiplayer',
            room ? roomSummary(room) : 'Create a match and share a link',
            () => ctx.go('friends'),
            'play with friends online host create game match',
            'friends',
        )
        add(
            'Settings',
            'Player name, sound and controls',
            () => ctx.go('settings'),
            'audio volume keyboard controls fullscreen name',
            'settings',
        )
        if (!room) {
            for (const m of MODES)
                add(
                    MODE_NAMES[m.id] ?? m.id,
                    m.blurb,
                    () => {
                        draft.mode = m.id
                        ctx.go('practice')
                    },
                    'mode ' + m.id,
                    '',
                    true,
                )
            for (const m of MAPS)
                add(
                    m.name,
                    m.size,
                    () => {
                        draft.map = m.id
                        ctx.go('practice')
                    },
                    'map',
                    '',
                    true,
                )
            for (let n = 0; n <= 7; n++)
                add(
                    n + ' bot' + (n === 1 ? '' : 's'),
                    'Set local opponents',
                    () => {
                        a.setBots(n)
                        ctx.go('practice')
                    },
                    'bots ' + n,
                    '',
                    true,
                )
        }
        for (const t of listThemes())
            add(
                t.name,
                t.id === theme.id ? 'Current theme' : 'Reload with this theme',
                () => switchTheme(t.id, 'hub'),
                'theme',
                '',
                true,
            )
        if (!results.children.length)
            results.append(span('No matches. Try “duel” or “3 bots”.', 'ra-note'))
    }
    search.oninput = filter
    filter()
    return panel
}

function practiceScreen(ctx: MenuContext) {
    const a = ctx.actions
    const panel = el('div', 'ra-panel ra-wide')
    panel.append(header('Local match', ctx))
    if (a.isOnline()) {
        panel.append(span('Leave the friends match to practise against bots.', 'ra-note'))
        panel.append(button('Leave match', () => a.leaveGame()))
        return panel
    }
    const mode = draft.mode || Match.state.mode
    const map = draft.map || a.currentMap()
    panel.append(
        heading('Mode', 'h3'),
        modeCards(mode, (id) => pick(ctx, id, null)),
    )
    panel.append(
        heading('Map', 'h3'),
        mapCards(map, (id) => pick(ctx, null, id)),
    )
    panel.append(heading('Theme', 'h3'), themePicker('practice'))
    const bots = a.botCount()
    const botRow = row('Bots')
    botRow.append(
        button(
            '−',
            () => {
                a.setBots(bots - 1)
                ctx.rerender()
            },
            'ra-small',
        ),
        span(String(bots), 'ra-value'),
        button(
            '+',
            () => {
                a.setBots(bots + 1)
                ctx.rerender()
            },
            'ra-small',
        ),
    )
    panel.append(botRow)
    panel.append(
        button(
            'Start',
            () => {
                void startPractice(a, mode, map).then(() => ctx.close())
            },
            'ra-primary',
        ),
    )
    return panel
}

function friendsScreen(ctx: MenuContext) {
    const a = ctx.actions
    const room = a.room()
    const panel = el('div', 'ra-panel ra-wide')
    panel.append(header(room ? 'Match lobby' : 'Multiplayer', ctx))
    panel.append(nameRow(a))
    if (!room) {
        const mode = draft.mode && draft.mode !== 'practice' ? draft.mode : 'ffa'
        const map = draft.map || a.currentMap()
        const modes = MODES.filter((m) => m.id !== 'practice')
        panel.append(
            heading('Mode', 'h3'),
            modeCards(mode, (id) => pick(ctx, id, null), modes),
        )
        panel.append(
            heading('Map', 'h3'),
            mapCards(map, (id) => pick(ctx, null, id)),
        )
        panel.append(heading('Theme', 'h3'), themePicker('friends'))
        panel.append(heading('Connection', 'h3'), transportRow(ctx))
        const create = button(
            'Create match and copy link',
            () => {
                create.disabled = true
                create.textContent = 'Creating…'
                void a.hostGame({ mode, map })
            },
            'ra-primary',
        )
        panel.append(create)
        panel.append(
            span('Friends open the link and land in your match. Up to 8 players.', 'ra-note'),
        )
        return panel
    }
    panel.append(span(roomStatus(room), 'ra-status'))
    if (room.notice) panel.append(span(room.notice, 'ra-note'))
    if (room.error) panel.append(span(room.error, 'ra-note ra-error'))
    if (!room.online)
        panel.append(span('Test mode: the link only works in this browser.', 'ra-note'))
    if (room.status === 'hosting') {
        panel.append(span('Your browser runs this match. Keep this tab open.', 'ra-note'))
    }
    if (room.via === 'server' && room.status === 'joined') {
        panel.append(
            span('Running on the game server. Anyone can leave without ending it.', 'ra-note'),
        )
    }
    if (room.status !== 'closed') {
        panel.append(linkBox(room.link))
        if (room.created) {
            panel.append(
                span(
                    'Link copied. Send it to a friend, or paste it in a private window to try it yourself.',
                    'ra-note',
                ),
            )
        }
    }
    if (room.status === 'hosting' || room.status === 'joined') {
        panel.append(heading('Players', 'h3'), playerList())
        if (Match.canChangeRecipe) {
            const fill = a.botFill()
            const fillRow = row('Bots fill empty slots')
            fillRow.append(
                button('−', () => a.setBotFill(fill - 1), 'ra-small'),
                span(fill ? `up to ${fill}` : 'off', 'ra-value ra-fill'),
                button('+', () => a.setBotFill(fill + 1), 'ra-small'),
            )
            panel.append(fillRow)
            const current = Match.state.mode
            const modes = MODES.filter((m) => m.id !== 'practice')
            panel.append(
                heading('Mode', 'h3'),
                modeCards(
                    current,
                    (id) => {
                        a.setMode(id)
                        Sound.play('uiTick')
                        setTimeout(ctx.rerender, 150)
                    },
                    modes,
                ),
            )
        }
    }
    panel.append(button(room.role === 'host' ? 'End match' : 'Leave match', () => a.leaveGame()))
    return panel
}

function transportRow(ctx: MenuContext) {
    const probe = lastProbe()
    if (!probe) void probeServer().then(() => ctx.rerender())
    const preference = transportPreference()
    const serverUsable = !!probe?.reachable && probe.open
    const autoPick = probe ? chooseTransport(probe, 'auto') : null
    const autoLabel =
        autoPick === null
            ? 'Auto · checking…'
            : autoPick === 'server'
              ? `Auto · server ${probe!.pingMs} ms`
              : 'Auto · your browser'
    const options: [string, string, boolean][] = [
        ['auto', autoLabel, true],
        [
            'server',
            serverUsable ? `Server · ${probe!.pingMs} ms` : 'Server · offline',
            serverUsable,
        ],
        ['p2p', 'Your browser hosts', true],
    ]
    const wrap = el('div', 'ra-row ra-stack')
    for (const [id, label, enabled] of options) {
        const b = button(
            label,
            () => {
                saveTransportPreference(id)
                Sound.play('uiTick')
                ctx.rerender()
            },
            id === preference ? 'ra-chip ra-on' : 'ra-chip',
        ) as HTMLButtonElement
        b.disabled = !enabled
        wrap.append(b)
    }
    return wrap
}

function settingsScreen(ctx: MenuContext) {
    const a = ctx.actions
    const panel = el('div', 'ra-panel')
    panel.append(header('Settings', ctx), nameRow(a))
    const themeRow = row('Theme', 'ra-row ra-stack')
    themeRow.append(themePicker('settings'))
    const aimRow = row('Keyboard aim')
    aimRow.append(
        button('−', () => setKeyboardAim(-10, ctx), 'ra-small'),
        span(`${Settings.keyboardSensitivity}%`, 'ra-value'),
        button('+', () => setKeyboardAim(10, ctx), 'ra-small'),
    )
    const volume = Math.round(Sound.getVolume() * 100)
    const volumeRow = row('Volume')
    volumeRow.append(
        button('−', () => setVolume(-0.1, ctx), 'ra-small'),
        span(`${volume}%`, 'ra-value'),
        button('+', () => setVolume(0.1, ctx), 'ra-small'),
    )
    const screenRow = row('Display')
    screenRow.append(
        button(
            isFullscreen() ? 'Exit fullscreen' : 'Fullscreen',
            () => void toggleFullscreen(),
            'ra-chip',
        ),
    )
    const pickupRow = row('Switch on pickup')
    for (const [id, label] of PICKUP_CHOICES) {
        pickupRow.append(
            button(
                label,
                () => {
                    Settings.setPickupSwitch(id)
                    Sound.play('uiTick')
                    ctx.rerender()
                },
                id === Settings.pickupSwitch ? 'ra-chip ra-on' : 'ra-chip',
            ),
        )
    }
    const controls = el('div', 'ra-controls')
    for (const [keys, what] of CONTROLS) {
        const line = el('div', 'ra-control')
        line.append(span(keys, 'ra-keys'), span(what, 'ra-what'))
        controls.append(line)
    }
    panel.append(
        themeRow,
        volumeRow,
        aimRow,
        screenRow,
        pickupRow,
        heading('Controls', 'h3'),
        controls,
    )
    return panel
}

async function startPractice(a: MenuActions, mode: string, map: string) {
    draft.mode = ''
    draft.map = ''
    if (map !== a.currentMap()) await a.loadMap(map)
    if (mode !== Match.state.mode) a.setMode(mode)
    a.restartMatch()
}

function pick(ctx: MenuContext, mode: string | null, map: string | null) {
    if (mode) draft.mode = mode
    if (map) draft.map = map
    Sound.play('uiTick')
    ctx.rerender()
}

function modeCards(selected: string, onPick: (id: string) => void, modes = MODES) {
    const grid = el('div', 'ra-cards')
    for (const m of modes) {
        const card = button('', () => onPick(m.id), `ra-card${m.id === selected ? ' ra-on' : ''}`)
        card.setAttribute('aria-pressed', String(m.id === selected))
        card.append(
            span(MODE_NAMES[m.id] ?? m.id, 'ra-card-name'),
            span(m.blurb, 'ra-card-blurb'),
            span(LENGTHS[m.id] ?? '', 'ra-card-meta'),
        )
        grid.append(card)
    }
    return grid
}

function mapCards(selected: string, onPick: (id: string) => void) {
    const grid = el('div', 'ra-cards ra-maps')
    for (const m of MAPS) {
        const card = button(
            '',
            () => onPick(m.id),
            `ra-card ra-map${m.id === selected ? ' ra-on' : ''}`,
        )
        const img = el('img', 'ra-thumb') as HTMLImageElement
        card.setAttribute('aria-pressed', String(m.id === selected))
        img.alt = ''
        img.src = mapThumb(m.id)
        card.append(img, span(m.name, 'ra-card-name'), span(m.size, 'ra-card-meta'))
        grid.append(card)
    }
    return grid
}

function mapThumb(id: string) {
    const cached = thumbs.get(id)
    if (cached) return cached
    const text = mapSources[id]!
    const rows = text.replace(/\r/g, '').split('\n').filter(Boolean)
    const cols = Math.max(...rows.map((r) => r.length))
    const cell = 6
    const canvas = document.createElement('canvas')
    canvas.width = cols * cell
    canvas.height = rows.length * cell
    const g = canvas.getContext('2d')!
    g.fillStyle = hex(theme.ui.panel)
    g.fillRect(0, 0, canvas.width, canvas.height)
    rows.forEach((line, y) => {
        for (let x = 0; x < line.length; x++) {
            const ch = line[x]
            if (ch === '0' || ch === '1' || ch === '2') {
                g.fillStyle =
                    ch === '1' ? TEAM_COLORS[1]! : ch === '2' ? TEAM_COLORS[2]! : hex(theme.ui.dim)
                g.fillRect(x * cell, y * cell, cell, cell)
            } else if (ch && ch !== ' ') {
                g.fillStyle = hex(theme.ui.accent)
                g.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4)
            }
        }
    })
    const src = canvas.toDataURL()
    thumbs.set(id, src)
    return src
}

function playerList() {
    const list = el('div', 'ra-players')
    for (const s of Match.standings() as {
        name: string
        local: boolean
        team: number
        ready: boolean
    }[]) {
        const line = el('div', `ra-player${s.local ? ' ra-me' : ''}`)
        const name = span(s.name, 'ra-player-name')
        if (s.team) name.style.color = TEAM_COLORS[s.team] ?? ''
        line.append(name, span(s.ready ? 'Ready' : '', 'ra-player-ready'))
        list.append(line)
    }
    return list
}

function linkBox(link: string) {
    const box = el('div', 'ra-linkbox')
    const input = el('input', 'ra-input ra-link') as HTMLInputElement
    input.readOnly = true
    input.value = link
    input.addEventListener('focus', () => input.select())
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') copy.click()
    })
    const copy = button(
        'Copy link',
        () => {
            void copyText(link).then((ok) => {
                if (!ok) input.select()
                copy.textContent = ok ? 'Copied' : 'Select and copy'
                setTimeout(() => (copy.textContent = 'Copy link'), 1500)
            })
        },
        'ra-small ra-primary',
    )
    box.append(input, copy)
    return box
}

function nameRow(a: MenuActions) {
    const nameRow = row('Name')
    const input = el('input', 'ra-input') as HTMLInputElement
    input.setAttribute('aria-label', 'Player name')
    input.value = a.playerName()
    input.maxLength = 24
    input.addEventListener('change', () => a.savePlayerName(input.value))
    nameRow.append(input)
    return nameRow
}

function header(title: string, ctx: MenuContext) {
    const bar = el('div', 'ra-header')
    bar.append(
        button('‹ Back', () => ctx.go('hub'), 'ra-back'),
        heading(title),
    )
    return bar
}

function brand() {
    const node = el('div', 'ra-brand')
    node.textContent = 'Raster Arena'
    return node
}

function recipeLine(a: MenuActions) {
    const m = Match.state
    const map = MAPS.find((x) => x.id === a.currentMap())?.name ?? a.currentMap()
    const parts = [MODE_NAMES[m.mode] ?? m.mode, map]
    if (m.mode !== 'practice') parts.push(LENGTHS[m.mode] ?? '')
    return parts.join(' · ')
}

function roomSummary(room: RoomInfo) {
    const players = Match.standings().length
    const where = room.role === 'host' ? 'Hosting' : room.via === 'server' ? 'On server' : 'Joined'
    return `${where} · ${players} in match`
}

export function roomStatus(room: RoomInfo) {
    switch (room.status) {
        case 'connecting':
            if (room.role === 'host') return 'Starting…'
            return room.via === 'server' ? 'Joining on the server…' : 'Joining…'
        case 'hosting':
            return `You are hosting · ${room.players ?? 1} in match`
        case 'joined':
            return [
                'Connected',
                room.route === 'server' ? 'server' : room.route,
                room.pingMs === null ? null : `${room.pingMs} ms`,
            ]
                .filter(Boolean)
                .join(' · ')
        case 'failed':
            return `Could not connect${room.error ? `: ${room.error}` : ''}`
        case 'closed':
            return room.role === 'guest' ? 'The host left the match.' : 'The match has ended.'
    }
}

function switchTheme(id: string, screen: Screen) {
    if (id === theme.id) return
    const params = new URLSearchParams(location.search)
    params.set('theme', id)
    if (screen === 'practice' || screen === 'friends') {
        params.set('setup', screen)
        params.set('pickMode', draft.mode)
        params.set('pickMap', draft.map)
    }
    location.search = params.toString()
}

function setKeyboardAim(delta: number, ctx: MenuContext) {
    Settings.setKeyboardSensitivity(Settings.keyboardSensitivity + delta)
    Sound.play('uiTick')
    ctx.rerender()
}

function setVolume(delta: number, ctx: MenuContext) {
    Sound.setVolume(Sound.getVolume() + delta)
    Sound.play('uiTick')
    ctx.rerender()
}

function tile(title: string, sub: string, onClick: () => void, screen = '') {
    const node = button('', onClick, 'ra-tile')
    if (screen) node.dataset.screen = screen
    node.append(span(title, 'ra-tile-name'), span(sub, 'ra-tile-sub'))
    return node
}

function el(tag: string, className = '') {
    const node = document.createElement(tag)
    if (className) node.className = className
    return node
}

function span(text: string, className = '') {
    const node = el('span', className)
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
