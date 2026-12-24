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
} from '../net/p2p/room'
import { getServerUrl } from '../net/serverUrl'
import { chooseTransport, lastProbe, probeServer, transportPreference } from '../net/transport'
import { copyText } from '../ui/clipboard'
import { refreshMenu, showMenu } from '../ui/overlay'
import { syncUrl } from './url'

const BOT_FILL_CHECK_MS = 1000
const CREATED_KEY = 'ra-created'
const MAX_ROOM_PLAYERS = 8

export function createRoomControl({ network, predict, botLevel }) {
    const active = { room: null, session: null, moved: false, mapName: null }
    const botPeers = createBotPeers({ openLink: openBotLink, predict, level: botLevel })
    const botFill = { target: readBotFill(), adding: false }
    let pendingRecipe = null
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
            fail(err.message)
        }
    }

    function setMap(name) {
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

    function rejected(reason) {
        if (active.room) fail(reason === 'room_full' ? 'the match is full' : reason)
    }

    function closed(recipe) {
        if (active.room?.status !== 'joined') return
        active.room.status = 'closed'
        showMenu()
        if (active.room.role === 'guest') void moveToServer(active.room, recipe)
    }

    function setBotFill(target) {
        botFill.target = Math.max(0, Math.min(MAX_ROOM_PLAYERS, target))
        syncUrl({ fill: botFill.target })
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

    function info() {
        if (!active.room) return null
        const joined = active.room.status === 'joined'
        return {
            ...active.room,
            players: active.session ? active.session.peerCount : null,
            online: active.room.via === 'server' || hasOnlineSignaling(),
            pingMs: joined ? Math.round(network.getNetStats().rttMs) : null,
        }
    }

    async function host({ mode, map } = {}) {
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

    async function hostPeerRoom(room) {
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
        active.room.status = 'hosting'
        if (active.room.created) showMenu()
        else refreshMenu()
    }

    async function joinPeerRoom(room) {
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
        active.room.status = 'joined'
        setTimeout(() => void updateRoute(), 1000)
    }

    async function joinServerRoom(room) {
        pendingRecipe = { mode: room.mode, timeLimitS: room.timeLimitS, fragLimit: room.fragLimit }
        await network.connect({
            url: getServerUrl(),
            username: playerName(),
            outfit: playerOutfit(),
            roomId: `friends-${room.code}`,
            map: room.mapName,
        })
        active.room.status = 'joined'
        active.room.route = 'server'
        refreshMenu()
    }

    async function moveToServer(room, recipe = null) {
        if (active.moved) return false
        active.moved = true
        const probe = await probeServer({ force: true })
        if (chooseTransport(probe, 'server') !== 'server') return false
        const moved = {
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
            fail(err.message)
            return true
        }
    }

    async function moveToBrowser(room, created) {
        const moved = { ...room, via: 'p2p', role: created ? 'host' : 'guest' }
        active.moved = true
        active.room = {
            ...active.room,
            ...moved,
            status: 'connecting',
            error: null,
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
            fail(err.message)
        }
        return true
    }

    async function updateRoute() {
        if (!active.room || active.room.via === 'server') return
        active.room.route = await network.getRoute().catch(() => null)
        refreshMenu()
    }

    async function openBotLink() {
        if (active.session) return { link: active.session.addLocalPeer(), roomId: active.room.code }
        return { url: getServerUrl(), roomId: `friends-${active.room.code}`, map: currentMap() }
    }

    function fail(message) {
        active.room.status = 'failed'
        active.room.error = message
        showMenu()
    }
}

function readBotFill() {
    const wanted = Number(new URLSearchParams(location.search).get('fill')) || 0
    return Math.max(0, Math.min(MAX_ROOM_PLAYERS, wanted))
}

function roomSearch(room) {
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
