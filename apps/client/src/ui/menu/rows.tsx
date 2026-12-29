import { LEVELS, levelOf } from '../../bot/levels'
import { MAX_BOTS } from '../../bot/params'
import { DEFAULT_SKIN, MULTIPLAYER_SKINS } from '../../core/outfits'
import type { Outfit } from '../../core/playerOutfit'
import { Settings } from '../../core/settings'
import { Sound } from '../../audio/sound'
import { Match } from '../../game/match'
import { PickupSwitch, type PickupMode } from '../../game/weaponChoice'
import {
    TRANSPORTS,
    chooseTransport,
    lastProbe,
    saveTransportPreference,
    transportPreference,
} from '../../net/transport'
import { isShakeEnabled, setShakeEnabled } from '../../render/camera'
import { listThemes, themeAfter } from '../../themes'
import { activeTheme, savedThemeId } from '../../themes/active'
import { copyText } from '../clipboard'
import { canDownloadApp, downloadApp } from '../desktopApp'
import { isFullscreen, toggleFullscreen } from '../fullscreen'
import { keepInBrowser } from '../inviteChoice'
import {
    COLOR_NAMES,
    LOOK_NAMES,
    MAPS,
    MODES,
    SOLO_MODES,
    THEME_NOTES,
    cycle,
    mapAfter,
    mapName,
    modeOf,
    onlineMode,
    parseInvite,
    parseQuickStart,
    type QuickStart,
} from './catalog'
import { Icon } from './icons'
import { refresh, toast } from './store'
import { canPaintAhead, lookThumb, mapThumb, themeThumb } from './thumbs'
import type { MenuActions, Page, RoomInfo, Row, Section } from './types'

export type RowContext = {
    version: number
    actions: MenuActions
    go(page: Page): void
    close(): void
    play(): void
}

const PICKUP_NAMES: Record<PickupMode, string> = {
    [PickupSwitch.BETTER]: 'If better',
    [PickupSwitch.ALWAYS]: 'Always',
    [PickupSwitch.NEVER]: 'Never',
}
const MAX_FILL = 8

export function pageSections(page: Page, ctx: RowContext): Section[] {
    if (page === 'look') return [{ id: 'looks', rows: lookRows(ctx) }]
    if (page === 'theme') return [{ id: 'themes', rows: themeRows(ctx) }]
    if (page === 'map') return [{ id: 'maps', rows: mapRows(ctx) }]
    if (page === 'mode') return [{ id: 'modes', rows: modeRows(ctx) }]
    if (page === 'level') return [{ id: 'levels', rows: levelRows(ctx) }]
    if (page === 'settings') return [{ id: 'settings', rows: settingRows(ctx) }]
    return rootSections(ctx)
}

export function searchableRows(ctx: RowContext): Row[] {
    const { actions: a } = ctx
    return [
        ...rootSections(ctx).flatMap((section) => section.rows),
        ...lookRows(ctx),
        ...colorRows(ctx),
        ...themeRows(ctx),
        ...(a.room() ? [] : mapRows(ctx)),
        ...(canChangeMode(a) ? [...modeRows(ctx), ...levelRows(ctx)] : []),
        ...settingRows(ctx).filter((row) => !a.room() || row.id !== 'name'),
        ...(a.room() ? [] : [restartRow(ctx)]),
    ]
}

export function typedRow(query: string, ctx: RowContext): Row | null {
    const invite = parseInvite(query)
    if (invite) {
        return {
            id: 'join',
            label: 'Join this match',
            hint: 'Opens the invite link you pasted',
            icon: <Icon name="friends" />,
            run: () => {
                keepInBrowser(`?${invite}`)
                location.search = invite
            },
        }
    }
    const quickStart = ctx.actions.room() ? null : parseQuickStart(query, listThemes())
    return quickStart && quickStartRow(quickStart, ctx)
}

export function warmThumbs() {
    if (!canPaintAhead()) return
    for (const { id } of listThemes()) themeThumb(id)
    for (const look of LOOK_NAMES.keys()) lookThumb(look, wornSkin(), activeTheme.id)
    for (const { id } of MAPS) mapThumb(id, activeTheme.id)
}

export function currentRow(page: Page, a: MenuActions) {
    if (page === 'look') return `look:${a.playerOutfit().look ?? 'auto'}`
    if (page === 'theme') return `theme:${activeTheme.id}`
    if (page === 'map') return `map:${a.currentMap()}`
    if (page === 'mode') return `mode:${a.wantedMode()}`
    if (page === 'level') return `level:${a.botLevel()}`
    if (page === 'settings') return 'volume'
    return a.room()?.created ? 'invite' : 'play'
}

function matchLine(a: MenuActions) {
    const map = mapName(a.currentMap())
    const mode = modeOf(a.wantedMode()).name
    if (a.room()) return `${mode} on ${map}`
    return `${mode} on ${map} ${botPhrase(a.botCount(), a.botLevel())}`
}

export function stepTheme(a: MenuActions, direction: number) {
    a.setTheme(themeAfter(a.wantedTheme(), direction))
    a.saveTheme()
    Sound.play('uiTick')
    refresh()
}

export function stepMap(a: MenuActions, direction: number) {
    Sound.play('uiTick')
    void a.loadMap(mapAfter(a.wantedMap(), direction)).then(refresh)
}

export function inviteFriends(a: MenuActions) {
    toast('Creating the match and copying your link')
    void a.hostGame({ mode: onlineMode(a.wantedMode()), map: a.currentMap() })
}

export function roomStatus(room: RoomInfo) {
    switch (room.status) {
        case 'connecting':
            return room.role === 'host' ? 'Starting your match' : 'Joining the match'
        case 'hosting':
            return 'You are hosting. Keep the game open.'
        case 'joined':
            return ['Connected', room.route, room.pingMs === null ? null : `${room.pingMs} ms`]
                .filter(Boolean)
                .join(' · ')
        case 'failed':
            return `Could not connect${room.error ? `: ${room.error}` : ''}`
        case 'closed':
            return 'The match has ended'
    }
}

function rootSections(ctx: RowContext): Section[] {
    const { actions: a, go } = ctx
    const room = a.room()
    const arena: Row[] = [
        {
            id: 'theme',
            label: 'Theme',
            value: activeTheme.name,
            thumb: themeThumb(activeTheme.id),
            keywords: ['skin', 'look', 'style'],
            opens: true,
            step: (direction) => stepTheme(a, direction),
            run: () => go('theme'),
        },
    ]
    if (!room) {
        arena.push({
            id: 'map',
            label: 'Map',
            value: mapName(a.currentMap()),
            thumb: mapThumb(a.currentMap(), activeTheme.id),
            keywords: ['level', 'arena'],
            opens: true,
            leadsTo: [{ map: mapAfter(a.wantedMap()) }],
            step: (direction) => stepMap(a, direction),
            run: () => go('map'),
        })
    }
    if (canChangeMode(a)) {
        arena.push({
            id: 'mode',
            label: 'Mode',
            value: modeOf(a.wantedMode()).name,
            icon: <Icon name="mode" />,
            keywords: ['rules', 'game'],
            opens: true,
            step: (direction) => {
                const ids = modesFor(a).map((mode) => mode.id)
                changeMode(a, cycle(ids, a.wantedMode(), direction))
            },
            run: () => go('mode'),
        })
    }
    if (!room) arena.push(botsRow(a), levelRow(ctx))
    else if (Match.canChangeRecipe) arena.push(fillRow(a), levelRow(ctx))
    return [
        { id: 'play', rows: room ? roomRows(room, ctx) : localRows(ctx) },
        { id: 'player', heading: 'Player', rows: [lookRow(ctx), colorRow(a)] },
        { id: 'arena', heading: 'Arena', rows: arena },
        {
            id: 'more',
            heading: 'More',
            rows: [
                {
                    id: 'settings',
                    label: 'Settings',
                    hint: 'Name, sound, aim',
                    icon: <Icon name="settings" />,
                    keywords: ['options', 'preferences'],
                    opens: true,
                    run: () => go('settings'),
                },
                {
                    id: 'controls',
                    label: 'Controls',
                    hint: 'Every key in the game',
                    icon: <Icon name="keys" />,
                    keywords: ['keyboard', 'keys', 'shortcuts', 'help', 'bindings'],
                    opens: true,
                    run: () => go('controls'),
                },
                ...(canDownloadApp ? [downloadRow()] : []),
                ...(room ? [leaveRow(room, a)] : []),
            ],
        },
    ]
}

function localRows({ actions: a, play }: RowContext): Row[] {
    return [
        {
            id: 'play',
            label: a.isDemo() ? 'Play' : 'Resume',
            hint: matchLine(a),
            icon: <Icon name="play" />,
            keywords: ['start', 'continue', 'go', 'practice', 'bots'],
            run: play,
        },
        {
            id: 'invite',
            label: 'Invite friends',
            hint: `${modeOf(onlineMode(a.wantedMode())).name} online, link copied for you`,
            icon: <Icon name="friends" />,
            keywords: ['online', 'multiplayer', 'host', 'create', 'link', 'share', 'play', 'with'],
            run: () => inviteFriends(a),
        },
    ]
}

function roomRows(room: RoomInfo, ctx: RowContext): Row[] {
    if (room.status === 'failed' || room.status === 'closed') return []
    return [
        {
            id: 'play',
            label: 'Back to the match',
            icon: <Icon name="play" />,
            keywords: ['resume', 'continue', 'play'],
            run: ctx.play,
        },
        nameRow(ctx),
        {
            id: 'invite',
            label: 'Copy invite link',
            hint: room.link.replace(/^https?:\/\//, ''),
            icon: <Icon name="link" />,
            keywords: ['share', 'friends', 'url'],
            run: () => {
                void copyText(room.link).then((ok) =>
                    toast(ok ? 'Link copied' : 'Copying is blocked by the browser'),
                )
            },
        },
    ]
}

function leaveRow(room: RoomInfo, a: MenuActions): Row {
    const over = room.status === 'failed' || room.status === 'closed'
    return {
        id: 'leave',
        label: over ? 'Play against bots' : room.role === 'host' ? 'End match' : 'Leave match',
        hint: !over && room.role === 'host' ? 'Everyone is disconnected' : undefined,
        icon: <Icon name="leave" />,
        keywords: ['leave', 'end', 'quit', 'exit', 'disconnect'],
        run: () => a.leaveGame(),
    }
}

function downloadRow(): Row {
    return {
        id: 'download',
        label: 'Download for Mac',
        hint: 'The game in its own window',
        icon: <Icon name="download" />,
        keywords: ['app', 'desktop', 'install', 'macos', 'dmg'],
        action: 'download',
        run: () => {
            downloadApp()
            toast('Downloading Raster Arena for Mac')
        },
    }
}

function restartRow({ actions: a, play }: RowContext): Row {
    return {
        id: 'restart',
        label: 'Restart match',
        icon: <Icon name="restart" />,
        keywords: ['reset', 'again'],
        run: () => {
            a.restartMatch()
            play()
        },
    }
}

function botsRow(a: MenuActions): Row {
    const bots = a.botCount()
    const step = (direction: number) => {
        a.setBots((bots + direction + MAX_BOTS + 1) % (MAX_BOTS + 1))
        Sound.play('uiTick')
        refresh()
    }
    return {
        id: 'bots',
        label: 'Bots',
        value: String(bots),
        icon: <Icon name="bots" />,
        keywords: ['opponents', 'enemies', 'ai'],
        step,
        run: () => step(1),
    }
}

function levelRow({ actions: a, go }: RowContext): Row {
    const level = levelOf(a.botLevel())
    return {
        id: 'level',
        label: 'Bot level',
        value: level.name,
        icon: <Icon name="level" />,
        keywords: ['difficulty', 'skill', 'ai', 'bots'],
        opens: true,
        step: (direction) => {
            const ids = LEVELS.map(({ id }) => id)
            changeLevel(a, cycle(ids, level.id, direction))
        },
        run: () => go('level'),
    }
}

function fillRow(a: MenuActions): Row {
    const fill = a.botFill()
    const step = (direction: number) => {
        a.setBotFill((fill + direction + MAX_FILL + 1) % (MAX_FILL + 1))
        Sound.play('uiTick')
    }
    return {
        id: 'fill',
        label: 'Fill with bots',
        value: fill ? `Up to ${fill} players` : 'Off',
        icon: <Icon name="bots" />,
        keywords: ['bots', 'ai', 'slots'],
        step,
        run: () => step(1),
    }
}

function lookRow({ actions: a, go }: RowContext): Row {
    const { look } = a.playerOutfit()
    return {
        id: 'look',
        label: 'Character',
        value: look === null ? 'Automatic' : lookNames()[look],
        thumb: lookThumb(look ?? wornLook(), wornSkin(), activeTheme.id),
        keywords: ['look', 'skin', 'outfit', 'hero'],
        opens: true,
        step: (direction) => changeOutfit(a, { look: stepChoice(look, lookNames(), direction) }),
        run: () => go('look'),
    }
}

function colorRow(a: MenuActions): Row {
    const { color } = a.playerOutfit()
    const step = (direction: number) =>
        changeOutfit(a, { color: stepChoice(color, COLOR_NAMES, direction) })
    return {
        id: 'color',
        label: 'Colour',
        hint: Match.state.teams ? 'Your team colour is used in this mode' : undefined,
        value: color === null ? 'Automatic' : COLOR_NAMES[color],
        icon: <Swatch skin={color === null ? null : MULTIPLAYER_SKINS[color]} />,
        keywords: ['color', 'skin', 'paint'],
        step,
        run: () => step(1),
    }
}

function lookNames() {
    return activeTheme.lookNames ?? LOOK_NAMES
}

function lookRows({ actions: a, close }: RowContext): Row[] {
    const saved = a.playerOutfit().look
    const skin = wornSkin()
    const choose = (look: number | null) => () => {
        changeOutfit(a, { look })
        close()
    }
    return [
        ...lookNames().map((name, look) => ({
            id: `look:${look}`,
            label: name,
            thumb: lookThumb(look, skin, activeTheme.id),
            keywords: ['character', 'look', 'skin'],
            current: saved === look,
            action: 'wear',
            run: choose(look),
        })),
        {
            id: 'look:auto',
            label: 'Automatic character',
            hint: 'Picked so you stand out',
            icon: <Icon name="swap" />,
            keywords: ['character', 'look', 'random'],
            current: saved === null,
            action: 'use',
            run: choose(null),
        },
    ]
}

function colorRows({ actions: a, close }: RowContext): Row[] {
    const saved = a.playerOutfit().color
    return COLOR_NAMES.map((name, color) => ({
        id: `color:${color}`,
        label: `${name} colour`,
        icon: <Swatch skin={MULTIPLAYER_SKINS[color]} />,
        keywords: ['color', 'skin'],
        current: saved === color,
        action: 'wear',
        run: () => {
            changeOutfit(a, { color })
            close()
        },
    }))
}

function Swatch({ skin }: { skin?: string | null }) {
    const background = skin ? activeTheme.skinColor(skin) : undefined
    return <i className="pal-swatch" style={{ background }} />
}

function themeRows({ actions: a, close }: RowContext): Row[] {
    return listThemes().map((theme) => ({
        id: `theme:${theme.id}`,
        label: theme.name,
        hint: THEME_NOTES[theme.id],
        thumb: themeThumb(theme.id),
        keywords: ['theme', 'skin'],
        current: theme.id === savedThemeId(),
        action: 'use this theme',
        leadsTo: [
            { theme: theme.id },
            { theme: savedThemeId() },
            { theme: themeAfter(theme.id, 1) },
            { theme: themeAfter(theme.id, -1) },
        ],
        run: () => {
            a.setTheme(theme.id)
            a.saveTheme()
            close()
        },
    }))
}

function mapRows({ actions: a, play }: RowContext): Row[] {
    return MAPS.map((map) => ({
        id: `map:${map.id}`,
        label: map.name,
        hint: `${map.blurb} · ${map.size}`,
        thumb: mapThumb(map.id, activeTheme.id),
        keywords: ['map', 'level'],
        current: map.id === a.currentMap(),
        action: 'play',
        leadsTo: [{ map: map.id }],
        run: () => void applyQuickStart(a, { map: map.id }).then(play),
    }))
}

function modeRows({ actions: a, play }: RowContext): Row[] {
    return modesFor(a).map((mode) => ({
        id: `mode:${mode.id}`,
        label: mode.name,
        hint: mode.blurb,
        value: mode.length,
        icon: <Icon name="mode" />,
        keywords: ['mode', ...mode.words],
        current: mode.id === a.wantedMode(),
        action: 'play',
        run: () => void applyQuickStart(a, { mode: mode.id }).then(play),
    }))
}

function levelRows({ actions: a, close }: RowContext): Row[] {
    return LEVELS.map((level, i) => ({
        id: `level:${level.id}`,
        label: level.name,
        hint: level.blurb,
        value: `${i + 1} of ${LEVELS.length}`,
        icon: <Icon name="level" />,
        keywords: ['bots', 'level', 'difficulty', 'skill', ...level.words],
        current: level.id === a.botLevel(),
        action: 'use',
        run: () => {
            changeLevel(a, level.id)
            close()
        },
    }))
}

function nameRow({ actions: a, go }: RowContext): Row {
    return {
        id: 'name',
        label: 'Player name',
        value: a.playerName(),
        icon: <Icon name="name" />,
        keywords: ['nickname', 'rename'],
        opens: true,
        action: 'rename',
        run: () => go('name'),
    }
}

function settingRows(ctx: RowContext): Row[] {
    const volume = Sound.getVolume()
    const stepVolume = (direction: number) => {
        Sound.setVolume(Sound.getVolume() + direction / 10)
        Sound.play('uiTick')
        refresh()
    }
    const stepAim = (direction: number) => {
        Settings.setKeyboardSensitivity(Settings.keyboardSensitivity + direction * 10)
        Sound.play('uiTick')
        refresh()
    }
    const stepPickup = (direction: number) => {
        Settings.setPickupSwitch(
            cycle(Object.values(PickupSwitch), Settings.pickupSwitch, direction),
        )
        Sound.play('uiTick')
        refresh()
    }
    const toggleNames = () => {
        Settings.setShowNames(!Settings.showNames)
        Sound.play('uiTick')
        refresh()
    }
    const toggleScoreBar = () => {
        Settings.setShowScoreBar(!Settings.showScoreBar)
        Sound.play('uiTick')
        refresh()
    }
    const toggleShake = () => {
        setShakeEnabled(!isShakeEnabled())
        Sound.play('uiTick')
        refresh()
    }
    const stepTransport = (direction: number) => {
        saveTransportPreference(cycle(TRANSPORTS, transportPreference(), direction))
        Sound.play('uiTick')
        refresh()
    }
    return [
        {
            id: 'volume',
            label: 'Volume',
            value: volume ? `${Math.round(volume * 100)}%` : 'Muted',
            meter: volume,
            action: volume ? 'mute' : 'unmute',
            icon: <Icon name="sound" />,
            keywords: ['sound', 'audio', 'mute', 'music'],
            step: stepVolume,
            run: () => {
                Sound.setVolume(volume ? 0 : 0.7)
                refresh()
            },
        },
        {
            id: 'fullscreen',
            label: 'Fullscreen',
            value: isFullscreen() ? 'On' : 'Off',
            action: 'toggle',
            icon: <Icon name="screen" />,
            keywords: ['display', 'window', 'screen'],
            run: () => void toggleFullscreen(),
        },
        nameRow(ctx),
        {
            id: 'names',
            label: 'Names above players',
            value: Settings.showNames ? 'On' : 'Off',
            action: 'toggle',
            icon: <Icon name="friends" />,
            keywords: ['nickname', 'tags', 'labels', 'show'],
            step: toggleNames,
            run: toggleNames,
        },
        {
            id: 'score-bar',
            label: 'Score bar',
            value: Settings.showScoreBar ? 'On' : 'Off',
            action: 'toggle',
            icon: <Icon name="level" />,
            keywords: ['timer', 'clock', 'time', 'hud', 'hide', 'show'],
            step: toggleScoreBar,
            run: toggleScoreBar,
        },
        {
            id: 'aim',
            label: 'Keyboard aim speed',
            value: `${Settings.keyboardSensitivity}%`,
            meter: (Settings.keyboardSensitivity - 50) / 150,
            icon: <Icon name="aim" />,
            keywords: ['sensitivity', 'arrows'],
            step: stepAim,
            run: () => stepAim(1),
        },
        {
            id: 'pickup',
            label: 'Switch weapon on pickup',
            value: PICKUP_NAMES[Settings.pickupSwitch ?? PickupSwitch.BETTER],
            icon: <Icon name="swap" />,
            keywords: ['auto', 'gun'],
            step: stepPickup,
            run: () => stepPickup(1),
        },
        {
            id: 'shake',
            label: 'Screen shake',
            value: isShakeEnabled() ? 'On' : 'Off',
            action: 'toggle',
            icon: <Icon name="screen" />,
            keywords: ['motion', 'calm', 'reduce', 'camera', 'accessibility'],
            step: toggleShake,
            run: toggleShake,
        },
        {
            id: 'connection',
            label: 'Online matches run on',
            value: transportLabel(),
            icon: <Icon name="signal" />,
            keywords: ['server', 'connection', 'p2p', 'network', 'host', 'ping'],
            step: stepTransport,
            run: () => stepTransport(1),
        },
    ]
}

function quickStartRow(quickStart: QuickStart, { actions: a, play, close }: RowContext): Row {
    const mode =
        quickStart.mode ?? (quickStart.online ? onlineMode(a.wantedMode()) : a.wantedMode())
    const map = quickStart.map ?? a.currentMap()
    const bots = quickStart.bots ?? (mode === 'duel' ? 1 : a.botCount())
    const theme = listThemes().find((t) => t.id === quickStart.theme)
    return {
        id: 'quick-start',
        label: `${modeOf(quickStart.online ? onlineMode(mode) : mode).name} on ${mapName(map)}`,
        hint: [
            quickStart.online
                ? 'Online, link copied for you'
                : capitalize(botPhrase(bots, quickStart.level ?? a.botLevel())),
            theme && `${theme.name} theme`,
        ]
            .filter(Boolean)
            .join(' · '),
        thumb: mapThumb(map, theme?.id ?? activeTheme.id),
        action: quickStart.online ? 'invite' : 'play',
        leadsTo: [{ map, theme: theme?.id }],
        run: () => {
            if (quickStart.online) {
                close()
                toast('Creating the match and copying your link')
                if (quickStart.theme) applyTheme(a, quickStart.theme)
                if (quickStart.level) a.setBotLevel(quickStart.level)
                void a.hostGame({ mode: onlineMode(mode), map })
            } else void applyQuickStart(a, quickStart).then(play)
        },
    }
}

async function applyQuickStart(a: MenuActions, quickStart: QuickStart) {
    if (quickStart.map && quickStart.map !== a.currentMap()) {
        await a.loadMap(quickStart.map, quickStart.theme)
        if (quickStart.theme) a.saveTheme()
    } else if (quickStart.theme) applyTheme(a, quickStart.theme)
    if (quickStart.mode && quickStart.mode !== a.wantedMode()) changeMode(a, quickStart.mode)
    if (quickStart.level) a.setBotLevel(quickStart.level)
    if (quickStart.bots !== undefined) a.setBots(quickStart.bots)
    if (!a.room()) a.restartMatch()
}

function applyTheme(a: MenuActions, id: string) {
    a.setTheme(id)
    a.saveTheme()
}

function changeOutfit(a: MenuActions, changes: Partial<Outfit>) {
    a.changeOutfit(changes)
    Sound.play('uiTick')
    refresh()
}

function stepChoice(current: number | null, names: string[], direction: number) {
    const count = names.length + 1
    const next = ((current ?? names.length) + direction + count) % count
    return next === names.length ? null : next
}

function wornSkin(): string {
    return Match.outfitOf(Match.localId!)?.skin ?? DEFAULT_SKIN
}

function wornLook(): number {
    return Match.outfitOf(Match.localId!)?.look ?? 0
}

function changeLevel(a: MenuActions, id: string) {
    a.setBotLevel(id)
    Sound.play('uiTick')
    refresh()
}

function changeMode(a: MenuActions, id: string) {
    a.setMode(id)
    if (!a.room() && id === 'duel') a.setBots(1)
    Sound.play('uiTick')
    refresh()
}

function canChangeMode(a: MenuActions) {
    const room = a.room()
    return !room || (a.isOnline() && Match.canChangeRecipe)
}

function modesFor(a: MenuActions) {
    return a.room() ? MODES.filter((mode) => !SOLO_MODES.includes(mode.id)) : MODES
}

function transportLabel() {
    const probe = lastProbe()
    const preference = transportPreference()
    if (preference === 'p2p') return 'This computer'
    const server = probe?.reachable ? `Server · ${probe.pingMs} ms` : null
    if (preference === 'server') return server ?? 'Server · offline'
    if (!probe) return 'Auto'
    return chooseTransport(probe, 'auto') === 'server' ? `Auto · ${server}` : 'Auto · this computer'
}

function botPhrase(bots: number, level: string) {
    if (bots === 0) return 'with no bots'
    return `against ${bots} ${levelOf(level).name} bot${bots === 1 ? '' : 's'}`
}

function capitalize(text: string) {
    return text.charAt(0).toUpperCase() + text.slice(1)
}
