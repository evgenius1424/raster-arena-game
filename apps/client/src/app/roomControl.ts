import { playerName } from '../core/playerName'
import { playerOutfit } from '../core/playerOutfit'
import { Match } from '../game/match'
import { MAX_ONLINE_BOTS, createBotPeers, isBotName } from '../net/botPeers'
import {
    hasOnlineSignaling,
    inviteLink,
    newRoomCode,
    openSignaling,
    readRoomParams,
    type RoomParams,
} from '../net/p2p/room'
import type { NetworkClient, Predictor } from '../net/client'
import type { HostSession } from '../net/host/hostSession'
import type { HostRecipe } from '../net/host/hostSim'
import type { RoomInfo } from '../ui/menu/types'
import { getServerUrl } from '../net/serverUrl'
import { chooseTransport, lastProbe, probeServer, transportPreference } from '../net/transport'
import { copyText } from '../ui/clipboard'
import { refreshMenu, showMenu } from '../ui/overlay'
import { syncUrl } from './url'

const BOT_FILL_CHECK_MS = 1000
const CREATED_KEY = 'ra-created'
const MAX_ROOM_PLAYERS = 8

declare global {
    interface Window {
        __hostSession?: HostSession
    }
}

type ActiveRoom = RoomParams & Omit<RoomInfo, 'players' | 'online' | 'pingMs'>
type RoomAddress = Pick<RoomParams, 'via' | 'code' | 'mode' | 'mapName'>

interface RoomControlOptions {
    network: NetworkClient
    predict: Predictor
    botLevel(): string
}

export function createRoomControl({ network, predict, botLevel }: RoomControlOptions) {
    const active = {
        room: null as ActiveRoom | null,
        session: null as HostSession | null,
        moved: false,
        mapName: null as string | null,
    }
    const botPeers = createBotPeers({ openLink: openBotLink, predict, level: botLevel })
    const botFill = { target: readBotFill(), adding: false }
    let pendingRecipe: HostRecipe | null = null
    setInterval(syncBotFill, BOT_FILL_CHECK_MS)

    return {
        connect,
        setMap,
        applyPendingRecipe,
        rejected,
        closed,
        setBotFill,
        botFill: () => botFill.target,
        stepBots: botPeers.step,
        applyBotLevel: botPeers.applyLevel,
        info,
        host,
        leave,
        currentMap,
    }

    async function connect() {
        const room = readRoomParams()
        if (!room) return
        const created = sessionStorage.getItem(CREATED_KEY) === room.code
        active.room = {
            ...room,
            created,
            status: 'connecting',
            link: inviteLink(room.code, room.via),
        }
        window.addEventListener('pagehide', () => {
            network.disconnect()
            active.session?.stop()
        })
        if (room.via === 'p2p') void probeServer()
        try {
            if (room.via === 'server') await joinServerRoom(room)
            else if (room.role === 'host') await hostPeerRoom(room)
            else await joinPeerRoom(room)
        } catch (err) {
            if (room.role === 'guest' && (await moveToServer(room))) return
            if (room.via === 'server' && (await moveToBrowser(room, created))) return
            fail(messageOf(err))
        }
    }

    function setMap(name: string) {
        active.mapName = name
    }

    function applyPendingRecipe() {
        if (!pendingRecipe || !Match.canChangeRecipe) return
        const recipe = pendingRecipe
        pendingRecipe = null
        if (Match.standings().length > 1) return
        const state = Match.state
        const differs =
            state.mode !== recipe.mode ||
            (recipe.timeLimitS > 0 && state.timeLimitMs !== recipe.timeLimitS * 1000) ||
            (recipe.fragLimit > 0 && state.fragLimit !== recipe.fragLimit)
        if (differs) Match.setMode(recipe.mode)
    }

    function rejected(reason: string) {
        if (active.room) fail(reason === 'room_full' ? 'the match is full' : reason)
    }

    function closed(recipe: { mode: string }) {
        if (active.room?.status !== 'joined') return
        active.room.status = 'closed'
        showMenu()
        if (active.room.role === 'guest') void moveToServer(active.room, recipe)
    }

    function setBotFill(target: number) {
        botFill.target = Math.max(0, Math.min(MAX_ROOM_PLAYERS, target))
        syncUrl({ fill: String(botFill.target) })
        syncBotFill()
        refreshMenu()
    }

    function syncBotFill() {
        if (!active.room || !network.isActive() || !Match.canChangeRecipe) {
            if (botPeers.count) botPeers.clear()
            return
        }
        const ours = new Set(botPeers.ids())
        const humans = Match.standings().filter((s) => !ours.has(s.id) && !isBotName(s.name)).length
        const wanted = Math.max(0, Math.min(MAX_ONLINE_BOTS, botFill.target - humans))
        if (botPeers.count < wanted && !botFill.adding) {
            botFill.adding = true
            void botPeers.add().finally(() => {
                botFill.adding = false
                refreshMenu()
            })
        } else if (botPeers.count > wanted) {
            botPeers.removeOne()
            refreshMenu()
        }
    }

    function info(): RoomInfo | null {
        if (!active.room) return null
        const joined = active.room.status === 'joined'
        return {
            ...active.room,
            players: active.session ? active.session.peerCount : null,
            online: active.room.via === 'server' || hasOnlineSignaling(),
            pingMs: joined ? Math.round(network.getNetStats().rttMs) : null,
        }
    }

    async function host({ mode, map }: { mode?: string; map?: string } = {}) {
        const probe = lastProbe() ?? (await probeServer())
        const room = {
            code: newRoomCode(),
            via: chooseTransport(probe, transportPreference()),
            mode: mode ?? Match.state.mode,
            mapName: map ?? currentMap(),
        }
        await copyText(inviteLink(room.code, room.via))
        sessionStorage.setItem(CREATED_KEY, room.code)
        location.search = roomSearch(room)
    }

    function leave() {
        const params = new URLSearchParams(location.search)
        params.delete('host')
        params.delete('join')
        params.delete('via')
        location.search = params.toString()
    }

    function currentMap() {
        return active.mapName ?? new URLSearchParams(location.search).get('mapfile') ?? 'crucible'
    }

    async function hostPeerRoom(room: RoomParams) {
        const signaling = await openSignaling(room.code)
        const { startHostSession } = await import('../net/host/hostSession')
        active.session = await startHostSession({
            mapName: room.mapName,
            recipe: { mode: room.mode, timeLimitS: room.timeLimitS, fragLimit: room.fragLimit },
            roomId: room.code,
            signaling,
            onPeersChange: refreshMenu,
        })
        if (import.meta.env.DEV) window.__hostSession = active.session
        await network.connect({
            username: playerName(),
            outfit: playerOutfit(),
            roomId: room.code,
            link: active.session.localLink,
        })
        updateRoom({ status: 'hosting' })
        if (active.room?.created) showMenu()
        else refreshMenu()
    }

    async function joinPeerRoom(room: RoomParams) {
        const signaling = await openSignaling(room.code)
        try {
            await network.connect({
                username: playerName(),
                outfit: playerOutfit(),
                roomId: room.code,
                signaling,
            })
        } finally {
            signaling.close()
        }
        updateRoom({ status: 'joined' })
        setTimeout(() => void updateRoute(), 1000)
    }

    async function joinServerRoom(room: RoomParams) {
        pendingRecipe = { mode: room.mode, timeLimitS: room.timeLimitS, fragLimit: room.fragLimit }
        await network.connect({
            url: getServerUrl(),
            username: playerName(),
            outfit: playerOutfit(),
            roomId: `friends-${room.code}`,
            map: room.mapName,
        })
        updateRoom({ status: 'joined', route: 'server' })
        refreshMenu()
    }

    async function moveToServer(room: RoomParams, recipe: { mode: string } | null = null) {
        if (active.moved) return false
        active.moved = true
        const probe = await probeServer({ force: true })
        if (chooseTransport(probe, 'server') !== 'server') return false
        const moved: RoomParams = {
            ...room,
            ...(recipe ?? {}),
            via: 'server',
            role: 'member',
            mapName: active.mapName ?? room.mapName,
        }
        active.room = {
            ...moved,
            status: 'connecting',
            link: inviteLink(room.code, 'server'),
            notice: recipe ? 'The host left, so the match moved to the server.' : null,
        }
        history.replaceState(null, '', `?${roomSearch(moved)}`)
        try {
            await joinServerRoom(moved)
            return true
        } catch (err) {
            fail(messageOf(err))
            return true
        }
    }

    async function moveToBrowser(room: RoomParams, created: boolean) {
        const moved: RoomParams = { ...room, via: 'p2p', role: created ? 'host' : 'guest' }
        active.moved = true
        active.room = {
            ...active.room,
            ...moved,
            status: 'connecting',
            link: active.room?.link ?? inviteLink(room.code),
            error: undefined,
            notice: created
                ? 'The game server is unreachable, so your browser hosts this match instead.'
                : 'The game server is unreachable, so you join the host’s browser instead.',
        }
        refreshMenu()
        if (created) history.replaceState(null, '', `?${roomSearch(moved)}`)
        try {
            if (created) await hostPeerRoom(moved)
            else await joinPeerRoom(moved)
        } catch (err) {
            fail(messageOf(err))
        }
        return true
    }

    async function updateRoute() {
        if (!active.room || active.room.via === 'server') return
        updateRoom({ route: await network.getRoute().catch(() => null) })
        refreshMenu()
    }

    async function openBotLink() {
        const code = active.room?.code
        if (active.session) return { link: active.session.addLocalPeer(), roomId: code }
        return { url: getServerUrl(), roomId: `friends-${code}`, map: currentMap() }
    }

    function updateRoom(changes: Partial<ActiveRoom>) {
        if (active.room) Object.assign(active.room, changes)
    }

    function fail(message: string) {
        updateRoom({ status: 'failed', error: message })
        showMenu()
    }
}

function readBotFill() {
    const wanted = Number(new URLSearchParams(location.search).get('fill')) || 0
    return Math.max(0, Math.min(MAX_ROOM_PLAYERS, wanted))
}

function messageOf(error: unknown) {
    return error instanceof Error ? error.message : String(error)
}

function roomSearch(room: RoomAddress) {
    const params = new URLSearchParams(location.search)
    params.delete('host')
    params.delete('join')
    params.delete('via')
    if (room.via === 'server') {
        params.set('join', room.code)
        params.set('via', 'server')
    } else {
        params.set('host', room.code)
    }
    params.set('mode', room.mode)
    params.set('mapfile', room.mapName)
    return params.toString()
}
