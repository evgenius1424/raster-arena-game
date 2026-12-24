import type { SoundGrid } from '../audio/spatial'
import { Sound } from '../audio/sound'
import { Settings } from '../core/settings'
import { playerName, savePlayerName } from '../core/playerName'
import { playerOutfit, savePlayerOutfit, type Outfit } from '../core/playerOutfit'
import { loadMapText, Map } from '../game/map'
import { Player } from '../game/player'
import { Physics, PhysicsConstants } from '../game/physics'
import { Render } from '../render'
import { Projectiles } from '../game/projectiles'
import { initFxTextures } from '../render/fx'
import { Bot } from '../bot/bot'
import { BotManager } from '../bot/manager'
import { MAX_BOTS } from '../bot/params'
import { preloadNavGraph } from '../bot/nav/graph'
import { NetworkClient } from '../net/client'
import type { InputMessage } from '../net/protocol'
import type { getView } from '../render/camera'
import type { Scene } from '../render/map'
import type { Remote } from '../render/sprites'
import { createInputSender } from '../net/inputSender'
import { readRoomParams } from '../net/p2p/room'
import { Match } from '../game/match'
import { createSim } from '../game/sim'
import {
    createTerrainWatch,
    findTerrain,
    type TerrainGrid,
    type TerrainWatch,
} from '../game/terrain'
import { applyInput, applyMovementInput, applyWeaponInput, clearInputFrame } from '../game/input'
import { mountOverlay, showMenu } from '../ui/overlay'
import { isTouch } from '../ui/device'
import { mapAfter } from '../ui/menu/catalog'
import { hideLoader } from '../loader'
import { themeAfter } from '../themes'
import { activeTheme, onThemeChange, saveTheme, setActiveTheme } from '../themes/active'
import { createRecorder, type Recorder } from '../game/recorder'
import { mountDevPanel } from '../ui/devPanel'
import { devSections } from './devTweaks'
import { readHumanInput } from './humanInput'
import { createNetStats } from './netStats'
import { createRoomControl } from './roomControl'
import { createSimEvents } from './simEvents'
import { slowMotionTime, watchFinalFrag } from './slowMotion'
import { readBotCount, readBotLevel, readMatchParams, syncUrl } from './url'

const AUTOPILOT_LEVEL = 'veteran'
const LOCAL_TICK_HZ = Number(new URLSearchParams(location.search).get('hz'))
const RECORD_KEY = 'F9'
const AUTOPILOT_MAX_CATCHUP = 3
const WARM_DELAY_MS = 600
const LONGEST_WAIT_MS = 700
const THEMES_AHEAD = isTouch ? 1 : 2
const FAR_CHEER = 0.35

interface DevHandles {
    localPlayer: Player
    Physics: typeof Physics
    Sound: typeof Sound
    network: NetworkClient
    Match: typeof Match
    getView?: typeof getView
}

declare global {
    interface Window {
        __ra?: DevHandles
        __recorder?: Recorder
    }
}

let watchTerrain: TerrainWatch
let wantedTheme = activeTheme.id
let loadingMap: string | null = null
let warming = 0

initFxTextures()
await Promise.all([
    Map.loadFromQuery(),
    preloadNavGraph(new URLSearchParams(location.search).get('mapfile') ?? 'crucible'),
])
Physics.setMap(Map.getText())
readTerrain()
if (LOCAL_TICK_HZ > 0) Physics.setTickRateHz(LOCAL_TICK_HZ)

const localPlayer = new Player()
Sound.attach(localPlayer, PhysicsConstants.PLAYER_HALF_H)
const recorder = setupRecorder()
const network = new NetworkClient()
let lastAppliedWorldSnapshotTick = -1
const demo = { active: false }
const inputSender = createInputSender(network, localPlayer)
const netStats = createNetStats(network)
const sim = createSim()
const simEvents = createSimEvents({
    getPlayers: visiblePlayers,
    localPlayer,
    onDamage: (victim, attacker) => BotManager.notifyDamage(victim, attacker),
})
let botLevel = readBotLevel()
const room = createRoomControl({
    network,
    predict: predictNetworkInput,
    botLevel: () => botLevel,
})
const remoteBotWrappers: Remote[] = []
let remoteBotWrapperSource: Player[] | null = null
const autopilot = {
    enabled: false,
    level: AUTOPILOT_LEVEL,
    controller: new Bot({ level: AUTOPILOT_LEVEL, player: localPlayer }),
    lastTick: null as number | null,
}

Render.initSprites(localPlayer)
Render.renderMap()

Match.init(sim, ...readMatchParams())
watchFinalFrag(() => network.isActive())
Match.setSender((bytes) => network.sendMatchCommand(bytes))
BotManager.init(localPlayer)
BotManager.setLevel(botLevel)
Match.register(localPlayer, { name: playerName(), local: true })
Match.setOutfit(playerOutfit())
for (let i = readBotCount(); i > 0; i--) BotManager.spawnBot()
afterReset()
setupPointerLock()
mountDevPanel(
    devSections({
        network,
        autopilot: () => (autopilot.enabled ? autopilot.level : 'off'),
        setAutopilot: (level) =>
            level === 'off' ? setAutopilotEnabled(false) : setAutopilotEnabled(true, level),
        netStats: netStats.isEnabled,
        setNetStats: netStats.setEnabled,
    }),
)
initNetwork()
room.connect()
Match.setActions({
    setBots,
    botCount: () => BotManager.getBots().length,
    botLevel: () => botLevel,
    setBotLevel,
    setMode,
    loadMap,
    restartMatch,
    setTheme,
    saveTheme: () => saveTheme(wantedTheme),
    wantedTheme: () => wantedTheme,
    isDemo: () => demo.active,
    play: endDemo,
    isOnline: () => network.isActive(),
    room: room.info,
    hostGame: room.host,
    botFill: room.botFill,
    setBotFill: room.setBotFill,
    leaveGame: room.leave,
    playerName,
    renamePlayer,
    playerOutfit,
    changeOutfit,
    currentMap: room.currentMap,
    wantedMap,
})
onThemeChange(() => {
    Render.applyTheme()
    Sound.applyTheme()
    void warmAhead()
})
Render.onDensityChange(() => void warmAhead())
listenForMatchSounds()
if (!readRoomParams()) startDemo()
mountOverlay()
if (room.info()?.created) showMenu()
if (import.meta.env.DEV) {
    window.__ra = { localPlayer, Physics, Sound, network, Match }
    void import('../render/camera').then((m) => (window.__ra!.getView = m.getView))
}

requestAnimationFrame((ts) => {
    gameLoop(ts, localPlayer)
    requestAnimationFrame(hideLoader)
    void warmAhead()
})

function setBots(count: number) {
    const target = Math.max(0, Math.min(MAX_BOTS, Math.floor(count)))
    while (BotManager.getBots().length < target) BotManager.spawnBot()
    while (BotManager.getBots().length > target) BotManager.removeBot(BotManager.getBots().at(-1)!)
    syncUrl({ bots: String(target) })
}

function setBotLevel(level: string) {
    botLevel = Settings.setBotLevel(level)
    BotManager.setLevel(level)
    room.applyBotLevel()
    syncUrl({ level })
}

async function loadMap(name: string) {
    loadingMap = name
    stopWarming()
    const [text] = await Promise.all([loadMapText(name), preloadNavGraph(name)])
    if (text) await Promise.race([Render.prepareScene({ text }), delay(LONGEST_WAIT_MS)])
    if (name !== loadingMap) return false
    loadingMap = null
    if (text) {
        await Render.wipe(() => {
            Map.loadFromText(text)
            Physics.setMap(text)
            readTerrain()
            Render.renderMap()
            sim.loadMap()
            restartMatch()
            syncUrl({ mapfile: name })
        })
    }
    void warmAhead()
    return text !== null
}

async function setTheme(id: string) {
    wantedTheme = id
    stopWarming()
    if (id === activeTheme.id) return void warmAhead()
    await Promise.race([Render.prepareScene({ themeId: id }), delay(LONGEST_WAIT_MS)])
    if (id !== wantedTheme || id === activeTheme.id) return
    void Render.wipe(() => setActiveTheme(id))
}

function delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

async function warmAhead() {
    const round = ++warming
    const map = await nextMap()
    if (round !== warming) return
    const [nextTheme, ...laterThemes] = nextThemes()
    const scenes = [nextTheme, map, ...laterThemes].filter((scene) => scene !== null)
    Render.keepScenes(scenes)
    await delay(WARM_DELAY_MS)
    for (const scene of scenes) {
        if (round !== warming) return
        await Render.warmScene(scene)
    }
}

function stopWarming() {
    warming++
}

function nextThemes(): Scene[] {
    return Array.from({ length: THEMES_AHEAD }, (_, i) => ({
        themeId: themeAfter(wantedTheme, i + 1),
    }))
}

// Only the opening screen steps through maps, so a match keeps none ready.
async function nextMap(): Promise<Scene | null> {
    if (!demo.active) return null
    const name = mapAfter(room.currentMap())
    void preloadNavGraph(name)
    const text = await loadMapText(name)
    return text ? { text } : null
}

function wantedMap() {
    return loadingMap ?? room.currentMap()
}

function startDemo() {
    demo.active = true
    setAutopilotEnabled(true, AUTOPILOT_LEVEL)
    Render.setHudVisible(false)
    Render.setCameraFollow(isTouch)
}

function endDemo() {
    if (!demo.active) return
    demo.active = false
    setAutopilotEnabled(false)
    Render.setHudVisible(true)
    Render.setCameraFollow(false)
    restartMatch()
    void warmAhead()
}

function renamePlayer(name: string) {
    const saved = savePlayerName(name)
    syncUrl({ name: null })
    Match.rename(saved)
    network.rename(saved)
}

function changeOutfit(changes: Partial<Outfit>) {
    const outfit = savePlayerOutfit(changes)
    Match.setOutfit(outfit)
    network.setOutfit(outfit)
}

function restartMatch() {
    Match.reset()
    afterReset()
    Sound.matchStart()
}

function setMode(mode: string) {
    Match.setMode(mode)
    afterReset()
    syncUrl({ mode })
}

function afterReset() {
    if (!sim.takeReset()) return
    Projectiles.clear()
    simEvents.forgetItems()
    simEvents.watchItems(() => Map.setItemTimers(sim.itemTimers()))
    BotManager.reset()
    if (autopilot.enabled) autopilot.controller.reset()
}

function visiblePlayers() {
    return network.isActive()
        ? [localPlayer, ...network.getRemotePlayers()]
        : BotManager.getAllPlayers()
}

function readTerrain() {
    const grid = terrainGrid()
    const terrain = findTerrain(grid)
    Sound.setGrid(grid, terrain)
    watchTerrain = createTerrainWatch(terrain, PhysicsConstants.PLAYER_HALF_H - 1)
}

function terrainGrid(): TerrainGrid & SoundGrid {
    return {
        cols: Map.getCols(),
        rows: Map.getRows(),
        tileW: PhysicsConstants.TILE_W,
        tileH: PhysicsConstants.TILE_H,
        solid: (col, row) => Map.isSolid(col, row),
        tile: (col, row) => Map.getTile(col, row),
    }
}

function listenForMatchSounds() {
    Match.onKill((event) => {
        if (event.attackerLocal) Sound.kill()
        if (event.attacker) Render.cheer(event.attackerLocal ? 1 : FAR_CHEER)
    })
}

function playFrameSounds(players: Player[]) {
    for (const cue of watchTerrain(players, performance.now())) {
        Render.playTerrainCue(cue)
        Sound.terrain(cue)
    }
    Sound.frame({
        players,
        projectiles: Projectiles.getAll(),
        tickMs: Physics.getTickMs(),
    })
}

function stepAutopilot(timestamp: number, players: Player[]) {
    const tick = Math.floor(timestamp / Physics.getTickMs())
    const due =
        autopilot.lastTick === null ? 1 : Math.min(AUTOPILOT_MAX_CATCHUP, tick - autopilot.lastTick)
    autopilot.lastTick = tick
    for (let i = 0; i < due; i++) autopilot.controller.update(players)
}

function setupRecorder() {
    const params = new URLSearchParams(location.search)
    if (params.get('record') !== '1') return null
    const recorder = createRecorder({
        map: params.get('mapfile') ?? 'crucible',
        tickMillis: Physics.getTickMs(),
    })
    window.__recorder = recorder
    window.addEventListener('keydown', (event) => {
        if (event.code !== RECORD_KEY) return
        event.preventDefault()
        recorder.download()
    })
    console.info(`Recording play. Press ${RECORD_KEY} to save.`)
    return recorder
}

function setupPointerLock() {
    const gameRoot = document.getElementById('game')
    gameRoot?.addEventListener('click', () => {
        Sound.unlock()
        const canvas = gameRoot.querySelector('canvas')
        if (!isTouch && canvas && document.pointerLockElement !== canvas) {
            canvas.requestPointerLock()
        }
    })
}

function gameLoop(timestamp: number, player: Player) {
    if (network.isActive()) {
        stepNetworkFrame(timestamp, player)
        requestAnimationFrame((ts) => gameLoop(ts, player))
        return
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

    if (!autopilot.enabled) readHumanInput(player)
    if (Match.frozen) clearInputFrame(player.input)
    applyMovementInput(player, player.input)
    player.input.pitchDelta = 0
    const steps = Physics.consumeTicks(slowMotionTime(timestamp))
    for (let i = 0; i < steps; i++) stepLocalTick(player)

    Match.dress(BotManager.getAllPlayers())
    Render.renderGame(player, BotManager.getBots())
    playFrameSounds(BotManager.getAllPlayers())
    requestAnimationFrame((ts) => gameLoop(ts, player))
}

function stepLocalTick(player: Player) {
    BotManager.update()
    const players = BotManager.getAllPlayers()
    if (autopilot.enabled) autopilot.controller.update(players)
    if (Match.frozen) for (const p of players) clearInputFrame(p.input)
    if (player.input.fire && !player.dead && player.ammo[player.currentWeapon] === 0) {
        Sound.dryFire(player)
    }
    simEvents.apply(sim.step())
    Projectiles.update(1)
    simEvents.watchItems(() => Map.setItemTimers(sim.itemTimers()))
    Match.advance(Physics.getTickMs())
    afterReset()
    recorder?.capture(players, (p) => p !== localPlayer)
}

function stepNetworkFrame(timestamp: number, player: Player) {
    network.flushSnapshots()
    player.prevAimAngle = player.aimAngle

    const remotePlayers = network.getRemotePlayers()
    for (const remote of remotePlayers) {
        remote.prevAimAngle = remote.aimAngle
    }

    if (autopilot.enabled) stepAutopilot(timestamp, [player, ...remotePlayers])
    else readHumanInput(player)

    inputSender.collect()
    applyInput(player)
    const steps = Physics.consumeTicks(timestamp)
    inputSender.send(steps)

    for (let i = 0; i < steps; i++) {
        Physics.stepPlayers([player], 1)
        player.update()
        Projectiles.update(1)
    }
    room.stepBots(timestamp, steps)
    player.decayVisualCorrection(0.85)

    network.updateInterpolation()
    netStats.update(timestamp)
    Match.dress([player, ...remotePlayers])
    Render.renderGame(player, getRemoteBotWrappers(remotePlayers))
    playFrameSounds([player, ...remotePlayers])
}

function getRemoteBotWrappers(remotePlayers: Player[]) {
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

function initNetwork() {
    network.setLocalPlayer(localPlayer)
    network.setHandlers({
        onOpen: () => {
            BotManager.removeAllBots()
            Projectiles.clear()
            simEvents.forgetItems()
        },
        onJoinRejected: room.rejected,
        onMatch: (json) => {
            Match.applyRemote(json, localPlayer.id)
            room.applyPendingRecipe()
        },
        onClose: () => {
            const recipe = { mode: Match.state.mode }
            Match.leaveRemote()
            sim.loadMap()
            afterReset()
            lastAppliedWorldSnapshotTick = -1
            netStats.update()
            room.closed(recipe)
        },
        onRoomState: async ({ map, tick_rate: tickRate }) => {
            syncTickRate(tickRate)
            if (map) {
                room.setMap(map)
                const loaded = await Map.loadFromName(map)
                if (loaded) {
                    await preloadNavGraph(map)
                    Physics.setMap(Map.getText())
                    readTerrain()
                    Render.renderMap()
                }
            }
        },
        onSnapshot: (snapshot) => {
            const tick = Number(snapshot?.tick ?? -1)
            if (Number.isFinite(tick)) {
                if (tick <= lastAppliedWorldSnapshotTick) return
                lastAppliedWorldSnapshotTick = tick
            }
            if (snapshot?.items) simEvents.watchItems(() => Map.setItemStates(snapshot.items!))
            if (snapshot?.events) simEvents.apply(snapshot.events)
        },
        onPlayerLeft: (playerId) => {
            Render.cleanupBotSprite(playerId)
        },
    })
    network.setPredictor(predictNetworkInput)
}

function predictNetworkInput(player: Player, input: InputMessage) {
    applyPredictedInput(player, input)
    Physics.stepPlayers([player], 1)
    player.update()
}

function syncTickRate(tickRate: number) {
    const hz = Number(tickRate)
    if (!Number.isFinite(hz) || hz <= 0) return
    Physics.setTickRateHz(hz)
    network.setServerTickRateHz(hz)
}

function applyPredictedInput(player: Player, input: InputMessage) {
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

function setAutopilotEnabled(enabled: boolean, level = autopilot.level) {
    autopilot.enabled = enabled
    autopilot.level = level
    autopilot.controller = new Bot({ level, player: localPlayer })
    if (!enabled) autopilot.controller.clearInputs()
}
