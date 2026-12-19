import { Input, Settings, Sound, WeaponId, Console } from '../core/helpers'
import { SkinId } from '../core/models'
import { Map } from '../game/map'
import { Player } from '../game/player'
import { Physics, PhysicsConstants } from '../game/physics'
import { Render } from '../render'
import { Projectiles } from '../game/projectiles'
import { loadAssets, ensureModelLoaded } from '../render/assets'
import { Bot } from '../bot/bot'
import { BotManager } from '../bot/manager'
import { preloadNavGraph } from '../bot/nav/graph'
import { NetworkClient } from '../net/client'
import {
    hasOnlineSignaling,
    inviteLink,
    newRoomCode,
    openSignaling,
    playerName,
    readRoomParams,
    savePlayerName,
} from '../net/p2p/room'
import { getBackendWsUrl } from '../net/wsEndpoint'
import { chooseTransport, probeServer, transportPreference } from '../net/lobby'
import { MAX_ONLINE_BOTS, createBotPeers, isBotName } from '../net/botPeers'
import { getGameTicket } from '../lib/api'
import { Match } from '../game/match'
import { World } from '../game/world'
import { applyWeaponInput, clearInputFrame } from '../game/input'
import { mountOverlay, refreshMenu, showMenu } from '../ui/overlay'
import { mountTitle } from '../ui/title'
import { createRecorder } from '../game/recorder'

const AIM_INPUT_SCALE = 0.5
const MAX_AIM_DELTA = 12
const KEY_AIM_SPEED = 2.6
const GAUNTLET_SPARK_OFFSET = PhysicsConstants.GAUNTLET_RANGE
const AUTOBOT_DIFFICULTIES = new Set(['easy', 'medium', 'hard'])
const LOCAL_TICK_HZ = Number(new URLSearchParams(location.search).get('hz'))
const RECORD_KEY = 'F9'
const AUTOBOT_MAX_CATCHUP = 3
const DRAIN_HP_PER_S = 10
const BOT_FILL_CHECK_MS = 1000
const SLOW_MO_MS = 1800
const SLOW_MO_EASE_MS = 600
const SLOW_MO_SCALE = 0.25

await loadAssets()
await Map.loadFromQuery()
await preloadNavGraph(new URLSearchParams(location.search).get('mapfile') ?? 'crucible')
Physics.setMap(Map.getRows(), Map.getCols(), Map.getBricksFlat())
Sound.setGrid(soundGrid())
if (LOCAL_TICK_HZ > 0) Physics.setTickRateHz(LOCAL_TICK_HZ)

const localPlayer = new Player()
Sound.attach(localPlayer, PhysicsConstants.PLAYER_HALF_H)
const recorder = setupRecorder()
const network = new NetworkClient()
let netDebugEnabled = false
let lastNetDebugUpdateAt = 0
let cachedNetDebugText = ''
let lastAppliedWorldSnapshotTick = -1
let seenItemStates = false
const slowMo = { last: 0, time: 0, until: 0 }
const botPeers = createBotPeers({ openLink: openBotLink, predict: predictNetworkInput })
const botFill = {
    target: Math.max(0, Math.min(8, Number(new URLSearchParams(location.search).get('fill')) || 0)),
    adding: false,
}
const p2p = { room: null, session: null, moved: false, mapName: null }
let pendingRecipe = null
let remoteBotWrappers = []
let remoteBotWrapperSource = null
const autoBot = {
    enabled: false,
    difficulty: 'medium',
    controller: new Bot({ difficulty: 'medium', player: localPlayer }),
}

await ensureModelLoaded(localPlayer.model, localPlayer.skin)

Render.initSprites(localPlayer)
Render.renderMap()
// In multiplayer, delay scene reveal until room_state arrives so the player
// doesn't flash at a random local spawn before the server position is known.
if (!window.__GAME_ROOM_ID) Render.setSceneReady(true)

const state = { lastMouseY: Input.mouseY, lastAimAt: 0, drainMs: 0 }
const netPending = { weaponSwitch: -1, weaponScroll: 0 }

Match.init(...readMatchParams())
Match.onReset(respawnEveryone)
watchFinalFrag()
Match.setSender((bytes) => network.sendMatchCommand(bytes))
BotManager.init(localPlayer)
Match.register(localPlayer, { name: playerName() || 'You', local: true })
const _autoBotsCount = window.__GAME_BOTS ?? 0
for (let i = 0; i < _autoBotsCount; i++) BotManager.spawnBot('medium')
spawnPlayer(localPlayer)
setupPointerLock()
World.configure({
    getPlayers: () => BotManager.getAllPlayers(),
    onDamage: (victim, attacker) => BotManager.notifyDamage(victim, attacker),
    localPlayer,
})
setupConsoleCommands()
initNetwork()
autoConnectFromLobby()
autoConnectRoom()
Match.setActions({
    setBots,
    setMode,
    loadMap,
    restartMatch,
    isOnline: () => network.isActive(),
    room: roomInfo,
    hostGame,
    botFill: () => botFill.target,
    setBotFill,
    leaveGame,
    playerName,
    savePlayerName,
    currentMap,
})
listenForMatchSounds()
mountOverlay()
if (!readRoomParams()) mountTitle()
if (import.meta.env.DEV) {
    window.__ra = { localPlayer, Physics, Sound, network, Match }
    void import('../render/camera').then((m) => (window.__ra.getView = m.getView))
}

requestAnimationFrame((ts) => gameLoop(ts, localPlayer))

function readMatchParams() {
    const params = new URLSearchParams(location.search)
    const number = (key) => Math.max(0, Math.floor(Number(params.get(key)) || 0))
    return [
        params.get('mode') ?? 'practice',
        { timeLimitS: number('time'), fragLimit: number('frags') },
    ]
}

function spawnPlayer(player) {
    const { col, row } = Map.getRandomRespawn()
    player.setXY(
        col * PhysicsConstants.TILE_W + PhysicsConstants.SPAWN_OFFSET_X,
        row * PhysicsConstants.TILE_H - PhysicsConstants.PLAYER_HALF_H,
    )
    player.prevX = player.x
    player.prevY = player.y
    player.aimAngle = 0
    player.prevAimAngle = 0
    player.facingLeft = false
    player.spawnProtection = PhysicsConstants.SPAWN_PROTECTION
}

function setBots(count) {
    const target = Math.max(0, Math.min(7, Math.floor(count)))
    while (BotManager.getBots().length < target) BotManager.spawnBot('medium')
    while (BotManager.getBots().length > target) BotManager.removeBot(BotManager.getBots().at(-1))
    syncUrl({ bots: String(target) })
}

async function loadMap(name) {
    const loaded = await Map.loadFromName(name)
    if (!loaded) return false
    await preloadNavGraph(name)
    Physics.setMap(Map.getRows(), Map.getCols(), Map.getBricksFlat())
    Sound.setGrid(soundGrid())
    Render.renderMap()
    restartMatch()
    syncUrl({ mapfile: name })
    return true
}

function restartMatch() {
    Match.reset()
    respawnEveryone()
    Sound.matchStart()
}

function setMode(mode) {
    Match.setMode(mode)
    syncUrl({ mode })
}

function respawnEveryone() {
    Projectiles.clear()
    for (const bot of BotManager.getBots()) BotManager.respawnBot(bot)
    localPlayer.respawn()
    spawnPlayer(localPlayer)
}

function soundGrid() {
    return {
        cols: Map.getCols(),
        rows: Map.getRows(),
        tileW: PhysicsConstants.TILE_W,
        tileH: PhysicsConstants.TILE_H,
        solid: (col, row) => Map.isBrick(col, row),
    }
}

function listenForMatchSounds() {
    Match.onKill((event) => {
        if (event.attackerLocal) Sound.kill()
    })
}

function playFrameSounds(players) {
    Sound.frame({
        players,
        projectiles: Projectiles.getAll(),
        tickMs: Physics.getFrameMs(),
    })
}

function announceItemChanges(before) {
    if (!before) return
    Map.getItems().forEach((item, i) => {
        if (before[i] === item.active) return
        const at = World.itemPosition(item)
        if (item.active) {
            Sound.itemRespawn(item.type, at)
            return
        }
        const near =
            Math.hypot(localPlayer.x - at.x, localPlayer.y - at.y) <=
            PhysicsConstants.PICKUP_RADIUS * 1.5
        Sound.pickup(item.type, at, near ? localPlayer : null)
    })
}

function stepAutoBot(timestamp, players) {
    const tick = Math.floor(timestamp / Physics.getFrameMs())
    const due =
        autoBot.lastTick == null ? 1 : Math.min(AUTOBOT_MAX_CATCHUP, tick - autoBot.lastTick)
    autoBot.lastTick = tick
    for (let i = 0; i < due; i++) autoBot.controller.update(players)
}

function setupRecorder() {
    const params = new URLSearchParams(location.search)
    if (params.get('record') !== '1') return null
    const recorder = createRecorder({
        map: params.get('mapfile') ?? 'crucible',
        tickMillis: Physics.getFrameMs(),
    })
    window.__recorder = recorder
    window.addEventListener('keydown', (event) => {
        if (event.code !== RECORD_KEY) return
        event.preventDefault()
        recorder.download()
    })
    Console.writeText?.(`Recording play. Press ${RECORD_KEY} to save.`)
    return recorder
}

function syncUrl(values) {
    const params = new URLSearchParams(location.search)
    for (const [key, value] of Object.entries(values)) params.set(key, value)
    history.replaceState(null, '', `?${params}`)
}

function setupPointerLock() {
    const gameRoot = document.getElementById('game')
    gameRoot?.addEventListener('click', () => {
        Sound.unlock()
        const canvas = gameRoot.querySelector('canvas')
        if (canvas && document.pointerLockElement !== canvas) {
            canvas.requestPointerLock()
        }
    })
}

function gameLoop(timestamp, player) {
    if (network.isActive()) {
        stepNetworkFrame(timestamp, player)
        requestAnimationFrame((ts) => gameLoop(ts, player))
        return
    }

    if (netDebugEnabled) {
        Render.setNetDebugOverlay('', false)
    }

    if (Match.paused) {
        Physics.consumeTicks(slowMotionTime(timestamp))
        Render.renderGame(player, BotManager.getBots())
        playFrameSounds(BotManager.getAllPlayers())
        requestAnimationFrame((ts) => gameLoop(ts, player))
        return
    }

    for (const p of BotManager.getAllPlayers()) {
        p.prevAimAngle = p.aimAngle
    }

    readHumanInput(player)
    if (Match.frozen) clearInputFrame(player.input)
    World.applyInput(player)
    const steps = Physics.consumeTicks(slowMotionTime(timestamp))
    for (let i = 0; i < steps; i++) stepLocalTick(player)

    applyTeamSkins(BotManager.getAllPlayers())
    Render.renderGame(player, BotManager.getBots())
    playFrameSounds(BotManager.getAllPlayers())
    requestAnimationFrame((ts) => gameLoop(ts, player))
}

function slowMotionTime(timestamp) {
    if (!slowMo.last) slowMo.time = timestamp
    const dt = slowMo.last ? timestamp - slowMo.last : 0
    slowMo.last = timestamp
    const left = slowMo.until - timestamp
    const scale =
        left <= 0
            ? 1
            : left > SLOW_MO_EASE_MS
              ? SLOW_MO_SCALE
              : 1 - (1 - SLOW_MO_SCALE) * (left / SLOW_MO_EASE_MS)
    slowMo.time += dt * scale
    return slowMo.time
}

function watchFinalFrag() {
    let phase = Match.state.phase
    Match.onChange(() => {
        const next = Match.state.phase
        const finished = next === 'ended' && (phase === 'live' || phase === 'overtime')
        if (finished && !network.isActive() && !Match.state.winner?.draw) {
            slowMo.until = performance.now() + SLOW_MO_MS
        }
        phase = next
    })
}

function applyTeamSkins(players) {
    const teams = Match.state.teams
    for (const p of players) {
        p.baseSkin ??= p.skin
        const team = teams ? Match.teamOf(p.id) : 0
        const skin = team === 1 ? SkinId.RED : team === 2 ? SkinId.BLUE : p.baseSkin
        if (p.skin !== skin) p.skin = skin
    }
}

function stepLocalTick(player) {
    BotManager.update()
    const players = BotManager.getAllPlayers()
    if (Match.frozen) for (const p of players) clearInputFrame(p.input)
    for (const p of players) {
        World.applyInput(p)
        if (p.input.fire) World.fire(p)
    }
    for (const p of players) p.update()
    player.checkRespawn()
    Physics.stepPlayers(players, 1)
    World.stepProjectiles()
    World.stepItems()
    Match.advance(Physics.getFrameMs())
    drainPlayers(players)
    recorder?.capture(players, (p) => p !== localPlayer)
}

function drainPlayers(players) {
    if (!Match.draining) {
        state.drainMs = 0
        return
    }
    state.drainMs += Physics.getFrameMs()
    if (state.drainMs < 1000) return
    state.drainMs -= 1000
    for (const p of players) p.drain(DRAIN_HP_PER_S)
}

function stepNetworkFrame(timestamp, player) {
    network.flushSnapshots()
    player.prevAimAngle = player.aimAngle

    const remotePlayers = network.getRemotePlayers()
    for (const remote of remotePlayers) {
        remote.prevAimAngle = remote.aimAngle
    }

    if (autoBot.enabled) stepAutoBot(timestamp, [player, ...remotePlayers])
    else readHumanInput(player)

    const input = player.input
    if (input.weaponSwitch >= 0) netPending.weaponSwitch = input.weaponSwitch
    netPending.weaponScroll += input.weaponScroll
    World.applyInput(player)

    const didSendInput = network.sendInput(
        {
            tick: timestamp | 0,
            key_up: player.keyUp,
            key_down: player.keyDown,
            key_left: player.keyLeft,
            key_right: player.keyRight,
            mouse_down: input.fire,
            weapon_switch: netPending.weaponSwitch,
            weapon_scroll: netPending.weaponScroll,
            aim_angle: player.aimAngle,
            facing_left: player.facingLeft,
        },
        timestamp,
    )
    if (didSendInput) {
        netPending.weaponSwitch = -1
        netPending.weaponScroll = 0
    }

    const steps = Physics.updateAllPlayers([player], timestamp)
    for (let i = 0; i < steps; i++) {
        player.update()
        Projectiles.update(1)
    }
    botPeers.step(timestamp, steps)
    player.decayVisualCorrection(0.85)

    network.updateInterpolation()
    updateNetDebugOverlay(timestamp)
    applyTeamSkins([player, ...remotePlayers])
    Render.renderGame(player, getRemoteBotWrappers(remotePlayers))
    playFrameSounds([player, ...remotePlayers])
}

function getRemoteBotWrappers(remotePlayers) {
    if (remotePlayers !== remoteBotWrapperSource) {
        remoteBotWrapperSource = remotePlayers
        if (remoteBotWrappers.length > remotePlayers.length) {
            remoteBotWrappers.length = remotePlayers.length
        }
        for (let i = 0; i < remotePlayers.length; i++) {
            const wrapper = remoteBotWrappers[i] ?? { player: remotePlayers[i] }
            wrapper.player = remotePlayers[i]
            remoteBotWrappers[i] = wrapper
        }
    }
    return remoteBotWrappers
}

function readHumanInput(player) {
    const input = player.input
    input.up = Input.keyUp
    input.down = Input.keyDown
    input.left = Input.keyLeft
    input.right = Input.keyRight
    input.lookLeft = Input.lookLeft
    input.lookRight = Input.lookRight
    input.fire = Input.isFiring && !player.dead
    input.pitchDelta += readAimDelta()
    if (Input.weaponSwitch >= 0) {
        input.weaponSwitch = Input.weaponSwitch
        Input.weaponSwitch = -1
    }
    if (Input.weaponScroll) {
        input.weaponScroll = Input.weaponScroll < 0 ? -1 : 1
        Input.weaponScroll = 0
    }
}

function readAimDelta() {
    const rawDelta = Input.pointerLocked ? extractPointerLockedDelta() : extractMouseDelta()
    let delta = 0
    if (rawDelta !== 0) {
        delta +=
            clamp(rawDelta, -MAX_AIM_DELTA, MAX_AIM_DELTA) *
            Settings.aimSensitivity *
            AIM_INPUT_SCALE
    }

    const now = performance.now()
    const dt = state.lastAimAt ? Math.min(0.05, (now - state.lastAimAt) / 1000) : 0
    state.lastAimAt = now
    const keyAim = (Input.aimDown ? 1 : 0) - (Input.aimUp ? 1 : 0)
    if (keyAim !== 0) delta += keyAim * KEY_AIM_SPEED * dt
    return delta
}

function initNetwork() {
    network.setLocalPlayer(localPlayer)
    network.setHandlers({
        onOpen: () => {
            BotManager.removeAllBots()
        },
        onJoinRejected: (reason) => {
            if (!p2p.room) return
            p2p.room.status = 'failed'
            p2p.room.error = reason === 'room_full' ? 'the match is full' : reason
            showMenu()
        },
        onMatch: (json) => {
            Match.applyRemote(json, localPlayer.id)
            applyPendingRecipe()
        },
        onClose: () => {
            const recipe = { mode: Match.state.mode }
            Match.leaveRemote()
            lastAppliedWorldSnapshotTick = -1
            if (p2p.room?.status !== 'joined') return
            p2p.room.status = 'closed'
            showMenu()
            if (p2p.room.role === 'guest') void moveToServer(p2p.room, recipe)
        },
        onRoomState: async (room) => {
            await syncTickRateFromRoom(room)
            if (room?.map) {
                p2p.mapName = room.map
                const loaded = await Map.loadFromName(room.map)
                if (loaded) {
                    await preloadNavGraph(room.map)
                    Physics.setMap(Map.getRows(), Map.getCols(), Map.getBricksFlat())
                    Sound.setGrid(soundGrid())
                    Render.renderMap()
                }
            }
            Render.setSceneReady(true)
        },
        onSnapshot: (snapshot) => {
            const tick = Number(snapshot?.tick ?? -1)
            if (Number.isFinite(tick)) {
                if (tick <= lastAppliedWorldSnapshotTick) return
                lastAppliedWorldSnapshotTick = tick
            }
            if (snapshot?.items) {
                const before = seenItemStates ? Map.getItems().map((item) => item.active) : null
                Map.setItemStates(snapshot.items)
                announceItemChanges(before)
                seenItemStates = true
            }
            if (snapshot?.events) applySnapshotEvents(snapshot.events)
        },
        onPlayerLeft: (playerId) => {
            Render.cleanupBotSprite(playerId)
        },
    })
    network.setPredictor(predictNetworkInput)
    setInterval(syncBotFill, BOT_FILL_CHECK_MS)
}

function predictNetworkInput(player, input) {
    applyPredictedInput(player, input)
    player.update()
    Physics.stepPlayers([player], 1)
}

async function openBotLink() {
    if (p2p.session) return { link: p2p.session.addLocalPeer(), roomId: p2p.room.code }
    return { url: getBackendWsUrl(), roomId: `friends-${p2p.room.code}`, map: currentMap() }
}

function syncBotFill() {
    if (!p2p.room || !network.isActive() || !Match.canChangeRecipe) {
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

function setBotFill(target) {
    botFill.target = Math.max(0, Math.min(8, target))
    syncUrl({ fill: botFill.target })
    syncBotFill()
    refreshMenu()
}

async function autoConnectFromLobby() {
    const roomId = window.__GAME_ROOM_ID
    const sessionId = window.__GAME_SESSION_ID
    if (!roomId || !sessionId) return

    const username = window.__GAME_NICKNAME || sessionId.slice(0, 8)
    const url = getBackendWsUrl()

    let ticket = null
    try {
        ticket = await getGameTicket(roomId)
    } catch (err) {
        Console.writeText(`[mp] Auto-connect failed: could not get ticket — ${err.message}`)
        return
    }

    try {
        Console.writeText(`[mp] Connecting to room ${roomId}...`)
        await network.connect({ url, username, roomId, ticket })
        Console.writeText(`[mp] Connected as ${username}`)
    } catch (err) {
        Console.writeText(`[mp] Auto-connect failed: ${err.message}`)
    }
}

async function autoConnectRoom() {
    const room = readRoomParams()
    if (!room) return
    p2p.room = { ...room, status: 'connecting', link: inviteLink(room.code, room.via) }
    window.addEventListener('pagehide', () => {
        network.disconnect()
        p2p.session?.stop()
    })
    if (room.via === 'p2p') void probeServer()
    try {
        if (room.via === 'server') await joinServerRoom(room)
        else if (room.role === 'host') await hostPeerRoom(room)
        else await joinPeerRoom(room)
    } catch (err) {
        if (room.role === 'guest' && (await moveToServer(room))) return
        p2p.room.status = 'failed'
        p2p.room.error = err.message
        showMenu()
    }
}

async function hostPeerRoom(room) {
    const signaling = await openSignaling(room.code)
    const { startHostSession } = await import('../net/host/hostSession')
    p2p.session = await startHostSession({
        mapName: room.mapName,
        recipe: { mode: room.mode, timeLimitS: room.timeLimitS, fragLimit: room.fragLimit },
        roomId: room.code,
        signaling,
        onPeersChange: refreshMenu,
    })
    if (import.meta.env.DEV) window.__hostSession = p2p.session
    await network.connect({
        username: playerName(),
        roomId: room.code,
        link: p2p.session.localLink,
    })
    p2p.room.status = 'hosting'
    showMenu()
}

async function joinPeerRoom(room) {
    const signaling = await openSignaling(room.code)
    try {
        await network.connect({ username: playerName(), roomId: room.code, signaling })
    } finally {
        signaling.close()
    }
    p2p.room.status = 'joined'
    setTimeout(() => void updateRoute(), 1000)
}

async function joinServerRoom(room) {
    pendingRecipe = { mode: room.mode, timeLimitS: room.timeLimitS, fragLimit: room.fragLimit }
    await network.connect({
        url: getBackendWsUrl(),
        username: playerName(),
        roomId: `friends-${room.code}`,
        map: room.mapName,
    })
    p2p.room.status = 'joined'
    p2p.room.route = 'server'
    refreshMenu()
}

async function moveToServer(room, recipe = null) {
    if (p2p.moved) return false
    p2p.moved = true
    const probe = await probeServer({ force: true })
    if (chooseTransport(probe, 'server') !== 'server') return false
    const moved = {
        ...room,
        ...(recipe ?? {}),
        via: 'server',
        role: 'member',
        mapName: p2p.mapName ?? room.mapName,
    }
    p2p.room = {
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
        p2p.room.status = 'failed'
        p2p.room.error = err.message
        showMenu()
        return true
    }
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

function roomInfo() {
    if (!p2p.room) return null
    const joined = p2p.room.status === 'joined'
    return {
        ...p2p.room,
        players: p2p.session ? p2p.session.peerCount : null,
        online: p2p.room.via === 'server' || hasOnlineSignaling(),
        pingMs: joined ? Math.round(network.getNetStats().rttMs) : null,
    }
}

async function updateRoute() {
    if (!p2p.room || p2p.room.via === 'server') return
    p2p.room.route = await network.getRoute().catch(() => null)
    refreshMenu()
}

async function hostGame({ mode, map } = {}) {
    const probe = await probeServer()
    const via = chooseTransport(probe, transportPreference())
    location.search = roomSearch({
        code: newRoomCode(),
        via,
        mode: mode ?? Match.state.mode,
        mapName: map ?? currentMap(),
    })
}

function currentMap() {
    return p2p.mapName ?? new URLSearchParams(location.search).get('mapfile') ?? 'crucible'
}

function leaveGame() {
    const params = new URLSearchParams(location.search)
    params.delete('host')
    params.delete('join')
    params.delete('via')
    location.search = params.toString()
}

async function syncTickRateFromRoom(room) {
    const hz = Number(room?.tick_rate ?? room?.tickRate)
    if (!Number.isFinite(hz) || hz <= 0) return
    Physics.setTickRateHz(hz)
    network.setServerTickRateHz(hz)
}

function setupConsoleCommands() {
    Console.registerCommand(
        'mp',
        async (args) => {
            const action = args[0]?.toLowerCase()

            if (!action) {
                Console.writeText(
                    `Multiplayer: ${network.isActive() ? 'connected' : 'disconnected'}`,
                )
                return
            }

            if (action === 'connect') {
                const username = args[1]?.trim()
                if (!username) {
                    Console.writeText('Usage: mp connect <username> [room]')
                    return
                }
                const roomId = args[2]?.trim() || 'room-1'
                const url = getBackendWsUrl()

                try {
                    Console.writeText(`Connecting to ${roomId}...`)
                    await network.connect({ url, username, roomId })
                    Console.writeText(`Connected as ${username}`)
                } catch (err) {
                    Console.writeText(`Connection failed: ${err.message}`)
                }
                return
            }

            if (action === 'disconnect') {
                network.disconnect()
                Console.writeText('Disconnected')
                return
            }

            Console.writeText('Usage: mp connect <username> [room] | mp disconnect')
        },
        'connect/disconnect multiplayer',
    )

    Console.registerCommand(
        'autobot',
        (args) => {
            const action = args[0]?.toLowerCase()
            const difficultyArg = args[1]?.toLowerCase()

            if (!action) {
                Console.writeText(
                    `autobot: ${autoBot.enabled ? 'on' : 'off'} (${autoBot.difficulty})`,
                )
                return
            }

            if (action === 'on' || AUTOBOT_DIFFICULTIES.has(action)) {
                const difficulty = AUTOBOT_DIFFICULTIES.has(action)
                    ? action
                    : (difficultyArg ?? autoBot.difficulty)
                if (!AUTOBOT_DIFFICULTIES.has(difficulty)) {
                    Console.writeText('Usage: autobot on [easy|medium|hard] | autobot off')
                    return
                }
                setAutoBotEnabled(true, difficulty)
                Console.writeText(
                    network.isActive()
                        ? `autobot enabled (${difficulty})`
                        : `autobot armed (${difficulty}); connect to multiplayer to use it`,
                )
                return
            }

            if (action === 'off') {
                setAutoBotEnabled(false)
                Console.writeText('autobot disabled')
                return
            }

            Console.writeText('Usage: autobot on [easy|medium|hard] | autobot off')
        },
        'drive the local multiplayer player with bot AI',
    )

    Console.registerCommand(
        'net_auto',
        (args) => {
            const mode = args[0]?.toLowerCase()
            if (!mode) {
                Console.writeText(
                    `net_auto: ${network.isAutoTuneEnabled() ? `on (${network.getAutoTuneProfile()})` : 'off'}`,
                )
                return
            }
            if (mode === 'on' || mode === '1') {
                network.setAutoTuneEnabled(true)
                Console.writeText(`net_auto enabled (${network.getAutoTuneProfile()})`)
                return
            }
            if (mode === 'off' || mode === '0') {
                network.setAutoTuneEnabled(false)
                Console.writeText('net_auto disabled')
                return
            }
            Console.writeText('Usage: net_auto on|off')
        },
        'toggle adaptive network tuning',
    )

    Console.registerCommand(
        'net_debug',
        (args) => {
            const mode = args[0]?.toLowerCase()
            if (!mode) {
                Console.writeText(`net_debug: ${netDebugEnabled ? 'on' : 'off'}`)
                return
            }
            if (mode === 'on' || mode === '1') {
                netDebugEnabled = true
                Console.writeText('net_debug enabled')
                return
            }
            if (mode === 'off' || mode === '0') {
                netDebugEnabled = false
                Render.setNetDebugOverlay('', false)
                Console.writeText('net_debug disabled')
                return
            }
            Console.writeText('Usage: net_debug on|off')
        },
        'toggle network debug HUD',
    )

    Console.registerCommand(
        'net_profile',
        (args) => {
            const mode = args[0]?.toLowerCase()
            const options = network.getTuningProfiles().join('|')
            if (!mode) {
                Console.writeText(
                    `net_profile: ${network.getCurrentTuningProfile()} (available: ${options})`,
                )
                return
            }
            if (!network.applyTuningProfile(mode)) {
                Console.writeText(`Usage: net_profile <${options}>`)
                return
            }
            Console.writeText(`net_profile set to ${network.getCurrentTuningProfile()}`)
        },
        'apply net tuning profile',
    )

    Console.registerCommand(
        'net_tune',
        (args) => {
            const name = args[0]
            if (!name) {
                const tuning = network.getTuning()
                const summary = Object.entries(tuning)
                    .map(([k, v]) => `${k}=${round(v, 3)}`)
                    .join(' ')
                Console.writeText(`net_tune: ${summary}`)
                return
            }

            const nextValRaw = args[1]
            if (nextValRaw == null) {
                const tuning = network.getTuning()
                if (!(name in tuning)) {
                    Console.writeText(`Unknown key: ${name}`)
                    return
                }
                Console.writeText(`${name}=${round(tuning[name], 3)}`)
                return
            }

            const nextVal = Number.parseFloat(nextValRaw)
            if (!Number.isFinite(nextVal)) {
                Console.writeText('Usage: net_tune <key> <number>')
                return
            }
            if (!network.setTuningValue(name, nextVal)) {
                Console.writeText(`Unknown/invalid key: ${name}`)
                return
            }
            const tuning = network.getTuning()
            Console.writeText(`${name}=${round(tuning[name], 3)}`)
        },
        'view/set networking tune params',
    )

    Console.registerCommand(
        'bot',
        (args) => {
            const action = args[0]?.toLowerCase()
            if (!action) {
                Console.writeText('Usage: bot add [count] | bot remove | bot clear')
                return
            }
            if (action === 'add') {
                const count = Number.parseInt(args[1] ?? '1', 10)
                const total = Number.isFinite(count) ? Math.max(1, count) : 1
                for (let i = 0; i < total; i++) BotManager.spawnBot('medium')
                Console.writeText(`Added ${total} bot${total === 1 ? '' : 's'}`)
                return
            }
            if (action === 'remove') {
                const bots = BotManager.getBots()
                if (!bots.length) {
                    Console.writeText('No bots to remove')
                    return
                }
                BotManager.removeBot(bots[bots.length - 1])
                Console.writeText('Removed 1 bot')
                return
            }
            if (action === 'clear') {
                BotManager.removeAllBots()
                Console.writeText('Removed all bots')
                return
            }
            Console.writeText('Usage: bot add [count] | bot remove | bot clear')
        },
        'add/remove bots',
    )

    Console.registerCommand(
        'rail_width',
        (args) => {
            if (!args[0]) {
                Console.writeText(`Rail width: ${Settings.railWidth}`)
                return
            }
            const val = Number.parseInt(args[0], 10)
            if (!Number.isFinite(val)) {
                Console.writeText('Usage: rail_width <number>')
                return
            }
            Console.writeText(`Rail width set to ${Settings.setRailWidth(val)}`)
        },
        'get/set rail width',
    )

    Console.registerCommand(
        'rail_trail',
        (args) => {
            if (!args[0]) {
                Console.writeText(`Rail trail: ${Settings.railTrailTime}`)
                return
            }
            const val = Number.parseInt(args[0], 10)
            if (!Number.isFinite(val)) {
                Console.writeText('Usage: rail_trail <ticks>')
                return
            }
            Console.writeText(`Rail trail set to ${Settings.setRailTrailTime(val)}`)
        },
        'get/set rail trail time',
    )

    Console.registerCommand(
        'rail_alpha',
        (args) => {
            if (!args[0]) {
                Console.writeText(
                    `Rail progressive alpha: ${Settings.railProgressiveAlpha ? 'on' : 'off'}`,
                )
                return
            }
            const val = args[0] === '1' || args[0]?.toLowerCase() === 'on'
            Console.writeText(
                `Rail progressive alpha set to ${Settings.setRailProgressiveAlpha(val) ? 'on' : 'off'}`,
            )
        },
        'toggle rail progressive alpha',
    )

    Console.registerCommand(
        'rail_color',
        (args) => {
            if (args.length < 3) {
                const color = Settings.railColor.toString(16).padStart(6, '0')
                Console.writeText(`Rail color: #${color} (usage: rail_color <r> <g> <b>)`)
                return
            }
            const r = Number.parseInt(args[0], 10)
            const g = Number.parseInt(args[1], 10)
            const b = Number.parseInt(args[2], 10)
            if (![r, g, b].every(Number.isFinite)) {
                Console.writeText('Usage: rail_color <r> <g> <b>')
                return
            }
            const next = Settings.setRailColor(r, g, b)
            Console.writeText(`Rail color set to #${next.toString(16).padStart(6, '0')}`)
        },
        'get/set rail color',
    )

    Console.registerCommand(
        'rail_type',
        (args) => {
            if (!args[0]) {
                Console.writeText(`Rail type: ${Settings.railType}`)
                return
            }
            const val = Number.parseInt(args[0], 10)
            if (!Number.isFinite(val)) {
                Console.writeText('Usage: rail_type <0|1|2>')
                return
            }
            Console.writeText(`Rail type set to ${Settings.setRailType(val)}`)
        },
        'get/set rail type',
    )
}

function applySnapshotEvents(events) {
    const pendingGauntletAttackers = []

    for (const event of events) {
        if (!event?.type) continue
        switch (event.type) {
            case 'weapon_fired':
                Sound.fire(getPlayerById(event.player_id), event.weapon_id)
                if (event.weapon_id === WeaponId.GAUNTLET) {
                    pendingGauntletAttackers.push(event.player_id)
                }
                break
            case 'projectile_spawn':
                Projectiles.spawnFromServer(event)
                break
            case 'rail':
                Render.addRailShot({
                    startX: event.start_x,
                    startY: event.start_y,
                    trace: { x: event.end_x, y: event.end_y },
                })
                break
            case 'shaft':
                Render.addShaftShot({
                    startX: event.start_x,
                    startY: event.start_y,
                    trace: { x: event.end_x, y: event.end_y },
                })
                break
            case 'bullet_impact':
                Render.addBulletImpact(event.x, event.y, { radius: event.radius ?? 2.5 })
                Sound.impact(event.x, event.y)
                break
            case 'gauntlet':
                {
                    const attackerId = pendingGauntletAttackers.shift()
                    const attacker = getPlayerById(attackerId)
                    if (attacker && !attacker.dead) {
                        const { x, y } = getWeaponTip(attacker, GAUNTLET_SPARK_OFFSET)
                        Render.addGauntletSpark(x, y, {
                            followPlayer: attacker,
                            weaponTipOffset: GAUNTLET_SPARK_OFFSET,
                        })
                    } else {
                        // Fallback if events arrive without matching attacker context.
                        Render.addGauntletSpark(event.x, event.y)
                    }
                }
                break
            case 'projectile_remove':
                // Explosion visuals/sounds come from the explicit `explosion` event.
                Projectiles.removeById(event.id, event.x, event.y, event.kind, {
                    emitEffects: false,
                })
                break
            case 'explosion':
                Render.addExplosion(event.x, event.y, event.kind)
                Sound.explode(event.kind, event.x, event.y)
                break
            case 'damage':
                handleDamageEvent(event)
                break
            default:
                break
        }
    }
}

function handleDamageEvent(event) {
    const targetId = event?.target_id
    if (!targetId) return

    const target = getPlayerById(targetId)

    if (!target) return

    const byLocal = event.attacker_id === localPlayer.id && target !== localPlayer
    if (byLocal) Sound.hit(event.amount)
    if (event.killed) {
        Match.remoteKill(targetId, event.attacker_id)
        Sound.death(target, event.amount)
    } else {
        Sound.pain(target, event.amount)
    }
}

function getPlayerById(playerId) {
    if (!playerId) return null
    if (playerId === localPlayer?.id) return localPlayer
    return network.getRemotePlayers().find((p) => p.id === playerId) ?? null
}

function applyPredictedInput(player, input) {
    if (!input) return
    player.keyUp = !!input.key_up
    player.keyDown = !!input.key_down
    player.keyLeft = !!input.key_left
    player.keyRight = !!input.key_right
    if (Number.isFinite(input.aim_angle)) {
        player.aimAngle = input.aim_angle
    }
    if (typeof input.facing_left === 'boolean') {
        player.facingLeft = input.facing_left
    }

    applyWeaponInput(player, input.weapon_switch, input.weapon_scroll)
}

function setAutoBotEnabled(enabled, difficulty = autoBot.difficulty) {
    autoBot.enabled = enabled
    autoBot.difficulty = difficulty
    autoBot.controller = new Bot({ difficulty, player: localPlayer })
    if (!enabled) autoBot.controller.clearInputs()
}

function updateNetDebugOverlay(now) {
    if (!netDebugEnabled || !network.isActive()) {
        Render.setNetDebugOverlay('', false)
        return
    }
    if (now - lastNetDebugUpdateAt >= 100) {
        const stats = network.getNetStats()
        cachedNetDebugText =
            `RTT ${round(stats.rttMs, 1)}ms  J ${round(stats.jitterMs, 1)}  ` +
            `Off ${round(stats.clockOffsetMs, 1)}\n` +
            `Interp ${round(stats.interpDelayMs, 1)}ms  Buf ${stats.snapshotBufferDepth}  ` +
            `Tick ${stats.latestSnapshotTick}\n` +
            `Render ${round(stats.renderServerTimeMs / Physics.getFrameMs(), 1)}t  ` +
            `Ext ${round(stats.extrapolationMs, 1)}ms  U+${round(stats.underrunBoostMs, 1)}  ` +
            `Corr ${round(stats.correctionErrorUnits, 2)}u b${round(stats.correctionBlend, 2)}  ` +
            `Inp ${stats.pendingInputCount}/${stats.unackedInputs} ` +
            `@${round(stats.inputSendHz, 0)}Hz  Stale ${stats.staleSnapshots}\n` +
            `Auto ${stats.autoTuneEnabled ? stats.autoTuneProfile : 'off'}`
        lastNetDebugUpdateAt = now
    }
    Render.setNetDebugOverlay(cachedNetDebugText, true)
}

function extractPointerLockedDelta() {
    const delta = Input.mouseDeltaY
    Input.mouseDeltaY = 0
    return delta
}

function extractMouseDelta() {
    const delta = Input.mouseY - state.lastMouseY
    state.lastMouseY = Input.mouseY
    return delta
}

function getWeaponTip(player, offset) {
    const origin = Physics.fireOrigin(player)
    const x = origin.x + Math.cos(player.aimAngle) * offset
    const y = origin.y + Math.sin(player.aimAngle) * offset
    return { x, y }
}

function round(value, digits = 2) {
    const m = 10 ** digits
    return Math.round(value * m) / m
}

function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val
}
