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
import type { Signaling } from '../net/p2p/signaling'
import type { NetworkClient } from '../net/client'
import type { HostSession } from '../net/host/hostSession'
import type { HostRecipe } from '../net/host/hostSim'
import type { RoomInfo } from '../ui/menu/types'
import { getServerUrl } from '../net/serverUrl'
import { chooseTransport, lastProbe, probeServer, transportPreference } from '../net/transport'
import { copyText } from '../ui/clipboard'
import { CREATED_KEY } from '../ui/inviteChoice'
import { refreshMenu, showMenu } from '../ui/overlay'
import { syncUrl } from './url'
import { sessionStore } from '../core/storage'

const BOT_FILL_CHECK_MS = 1000
const MAX_ROOM_PLAYERS = 8
const REJOIN_ATTEMPTS = 5
const REJOIN_PAUSE_MS = 2000
const REJOIN_ANSWER_MS = 6000

declare global {
    interface Window {
        __hostSession?: HostSession
    }
}

type ActiveRoom = RoomParams & Omit<RoomInfo, 'players' | 'online' | 'pingMs'>
type Recipe = HostRecipe
type RoomAddress = Pick<
    RoomParams,
    'via' | 'code' | 'mode' | 'mapName' | 'timeLimitS' | 'fragLimit'
>

interface RoomControlOptions {
    network: NetworkClient
    botLevel(): string
}

export function createRoomControl({ network, botLevel }: RoomControlOptions) {
    const active = {
        room: null as ActiveRoom | null,
        session: null as HostSession | null,
        signaling: null as Signaling | null,
        moving: false,
        leaving: false,
        mapName: null as string | null,
    }
    const botPeers = createBotPeers({ openLink: openBotLink, level: botLevel })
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
        const created = sessionStore.getItem(CREATED_KEY) === room.code
        active.room = {
            ...room,
            created,
            status: 'connecting',
            link: inviteLink(room.code, room.via),
        }
        window.addEventListener('pagehide', () => {
            active.leaving = true
            botPeers.clear()
            network.disconnect()
            active.session?.stop()
            active.signaling?.close()
        })
        window.addEventListener('pageshow', (event) => {
            if (event.persisted) location.reload()
        })
        if (room.via === 'p2p') void probeServer()
        try {
            if (room.via === 'server') await joinServerRoom(room)
            else if (room.role === 'host') await hostPeerRoom(room)
            else await joinPeerRoom(room)
        } catch (err) {
            if (active.moving) return
            if (room.role === 'guest' && (await moveToServer().catch(() => false))) return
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
        if (differs) Match.setMode(recipe.mode, recipe)
    }

    function rejected(reason: string) {
        if (active.room) fail(reason === 'room_full' ? 'the match is full' : reason)
    }

    function closed(recipe: Recipe) {
        if (active.leaving || active.room?.status !== 'joined') return
        updateRoom({ status: 'connecting', notice: 'The connection dropped. Reconnecting.' })
        showMenu()
        void rejoin(recipe)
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
            timeLimitS: mode ? 0 : Match.state.timeLimitMs / 1000,
            fragLimit: mode ? 0 : Match.state.fragLimit,
        }
        await copyText(inviteLink(room.code, room.via))
        sessionStore.setItem(CREATED_KEY, room.code)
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
        active.signaling ??= await openSignaling(room.code)
        const { startHostSession } = await import('../net/host/hostSession')
        active.session = await startHostSession({
            mapName: room.mapName,
            recipe: { mode: room.mode, timeLimitS: room.timeLimitS, fragLimit: room.fragLimit },
            roomId: room.code,
            signaling: active.signaling,
            onPeersChange: refreshMenu,
            onMoved: () => void followToServer(),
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

    async function joinPeerRoom(room: RoomParams, answerTimeoutMs?: number) {
        active.signaling ??= await openSignaling(room.code)
        await network.connect({
            username: playerName(),
            outfit: playerOutfit(),
            roomId: room.code,
            signaling: active.signaling,
            answerTimeoutMs,
        })
        updateRoom({ status: 'joined', notice: null })
        refreshMenu()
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

    async function rejoin(recipe: Recipe) {
        for (let attempt = 0; attempt < REJOIN_ATTEMPTS && !active.leaving; attempt++) {
            if (attempt > 0) await delay(REJOIN_PAUSE_MS)
            if (await joinAgain(recipe).catch(() => false)) return
        }
        updateRoom({ status: 'closed', notice: null })
        showMenu()
    }

    async function joinAgain(recipe: Recipe) {
        const room = active.room!
        if (room.via === 'p2p') {
            try {
                await joinPeerRoom(room, REJOIN_ANSWER_MS)
                return true
            } catch {
                return moveToServer(recipe)
            }
        }
        await joinServerRoom({ ...room, ...recipe })
        updateRoom({ notice: null })
        return true
    }

    async function followToServer() {
        if (active.moving || active.room?.via !== 'p2p') return
        active.moving = true
        const recipe = {
            mode: Match.state.mode,
            timeLimitS: Match.state.timeLimitMs / 1000,
            fragLimit: Match.state.fragLimit,
        }
        try {
            await moveToServer(recipe)
        } catch {
            await rejoin(recipe)
        } finally {
            active.moving = false
        }
    }

    async function moveToServer(recipe: Recipe | null = null) {
        const probe = await probeServer({ force: true })
        if (chooseTransport(probe, 'server') !== 'server') return false
        const room = active.room!
        const moved: RoomParams = {
            ...room,
            mode: recipe && recipe.mode !== 'practice' ? recipe.mode : room.mode,
            timeLimitS: recipe?.timeLimitS ?? room.timeLimitS,
            fragLimit: recipe?.fragLimit ?? room.fragLimit,
            via: 'server',
            role: 'member',
            mapName: active.mapName ?? room.mapName,
        }
        active.room = {
            ...moved,
            status: 'connecting',
            link: inviteLink(room.code, 'server'),
        }
        history.replaceState(null, '', `?${roomSearch(moved)}`)
        stopHosting()
        await joinServerRoom(moved)
        active.signaling?.announceMove()
        if (recipe) {
            updateRoom({ notice: 'The match moved to the server.' })
            showMenu()
        }
        return true
    }

    function stopHosting() {
        if (!active.session) return
        botPeers.clear()
        network.disconnect()
        active.session.stop()
        active.session = null
    }

    async function moveToBrowser(room: RoomParams, created: boolean) {
        const moved: RoomParams = { ...room, via: 'p2p', role: created ? 'host' : 'guest' }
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

function delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms))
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
    params.set('time', String(room.timeLimitS))
    params.set('frags', String(room.fragLimit))
    return params.toString()
}
