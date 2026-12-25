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
import type { Replica } from '../net/replica'
import { holdClock } from '../render/clock'
import type { getView } from '../render/camera'
import type { Scene } from '../render/map'
import type { Remote } from '../render/sprites'
import { readRoomParams } from '../net/p2p/room'
import { Match } from '../game/match'
import { createSim } from '../game/sim'
import {
    createTerrainWatch,
    findTerrain,
    type TerrainGrid,
    type TerrainWatch,
} from '../game/terrain'
import { applyMovementInput, clearInputFrame } from '../game/input'
import { mountOverlay, resumeMatch, showMenu } from '../ui/overlay'
import { warmThumbs } from '../ui/menu/rows'
import { toast } from '../ui/menu/store'
import type { Arena } from '../ui/menu/types'
import { isTouch } from '../ui/device'
import { QUICK_MATCH, mapAfter } from '../ui/menu/catalog'
import { hideLoader } from '../loader'
import { themeAfter } from '../themes'
import {
    activeTheme,
    onThemeChange,
    savedThemeId,
    saveTheme,
    setActiveTheme,
} from '../themes/active'
import { createRecorder, type Recorder } from '../game/recorder'
import { mountDevPanel } from '../ui/devPanel'
import { devSections } from './devTweaks'
import { readHumanInput } from './humanInput'
import { createNetStats } from './netStats'
import { forgetFragLink, hasFragLink, openFragLink } from './fragLink'
import { createRecap } from './recap'
import { createReplayScreen } from './replayScreen'
import { createRoomControl } from './roomControl'
import { createSimEvents } from './simEvents'
import { slowMotionTime, watchFinalFrag } from './slowMotion'
import { readBotCount, readBotLevel, readMatchParams, syncUrl } from './url'

const AUTOPILOT_LEVEL = 'veteran'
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
let expected: Arena[] = []

initFxTextures()
await Promise.all([
    Map.loadFromQuery(),
    preloadNavGraph(new URLSearchParams(location.search).get('mapfile') ?? 'crucible'),
])
Physics.setMap(Map.getText())
readTerrain()

const localPlayer = new Player()
Sound.attach(localPlayer, PhysicsConstants.PLAYER_HALF_H)
const recorder = setupRecorder()
const network = new NetworkClient(localPlayer)
let onlineResets = -1
let lastFrameAt = 0
const demo = { active: false }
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
    botLevel: () => botLevel,
})
const onlinePlayers: Player[] = []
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

const matchParams = readMatchParams()
let localMode = matchParams.mode

Match.init(sim, matchParams.mode, matchParams.limits)
watchFinalFrag(() => network.isActive())
Match.setSender((bytes) => network.sendMatchCommand(bytes))
BotManager.init(localPlayer)
BotManager.setLevel(botLevel)
Match.register(localPlayer, { name: playerName(), local: true })
sim.favour(localPlayer)
Match.setOutfit(playerOutfit())
for (let i = readBotCount(); i > 0; i--) BotManager.spawnBot()
afterReset()
const replayScreen = createReplayScreen({ localPlayer, onLeave: returnToMatch })
const recap = createRecap({
    screen: replayScreen,
    isOnline: () => network.isActive(),
    highlights: () => (network.isActive() ? network.getHighlights() : sim.highlights()),
    mapName: room.currentMap,
    play: resumeMatch,
})
setupPointerLock()
mountDevPanel(
    devSections({
        autopilot: () => (autopilot.enabled ? autopilot.level : 'off'),
        setAutopilot: (level) =>
            level === 'off' ? setAutopilotEnabled(false) : setAutopilotEnabled(true, level),
        netStats: netStats.isEnabled,
        setNetStats: netStats.setEnabled,
    }),
)
initNetwork()
const joinsRoom = !isTouch && readRoomParams() !== null
if (joinsRoom) void room.connect()
Match.setActions({
    setBots,
    botCount: () => BotManager.getBots().length,
    botLevel: () => botLevel,
    setBotLevel,
    setMode,
    wantedMode: () => (room.info() ? Match.state.mode : localMode),
    loadMap,
    expect,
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
if (!joinsRoom) startDemo()
mountOverlay()
if (room.info()?.created) showMenu()
const openedFrag = demo.active && hasFragLink() ? openFragLink() : null
if (openedFrag) recap.watchLink(openedFrag)
if (import.meta.env.DEV) {
    window.__ra = { localPlayer, Physics, Sound, network, Match }
    void import('../render/camera').then((m) => (window.__ra!.getView = m.getView))
}

requestAnimationFrame((timestamp) => {
    // Behind the loader, build all that the start of a match shows and plays.
    Render.setHudVisible(true)
    gameLoop(timestamp)
    Render.setHudVisible(!demo.active)
    Sound.prepare()
    requestAnimationFrame(hideLoader)
    if (hasFragLink() && !openedFrag) sayFragLinkFailed()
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

async function loadMap(name: string, themeId = wantedTheme) {
    loadingMap = name
    wantedTheme = themeId
    stopWarming()
    recap.close()
    const [text] = await Promise.all([loadMapText(name), preloadNavGraph(name)])
    if (text) await Promise.race([Render.prepareScene({ text, themeId }), delay(LONGEST_WAIT_MS)])
    if (name !== loadingMap) return false
    loadingMap = null
    if (text) {
        await Render.wipe(() => {
            Map.loadFromText(text)
            Physics.setMap(text)
            readTerrain()
            if (themeId === activeTheme.id) Render.renderMap()
            else setActiveTheme(themeId)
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
    const hinted = await expectedScenes()
    if (round !== warming) return
    const [nextTheme, ...laterThemes] = nextThemes()
    const scenes = [...hinted, nextTheme, map, ...laterThemes].filter((scene) => scene !== null)
    Render.keepScenes(scenes)
    for (const scene of hinted) {
        if (round !== warming) return
        await Render.prepareScene(scene)
    }
    await delay(WARM_DELAY_MS)
    for (const scene of scenes) {
        if (round !== warming) return
        await Render.warmScene(scene)
    }
    const previewing = activeTheme.id !== savedThemeId()
    if (round === warming && !isTouch && !previewing) warmThumbs()
}

function expect(arenas: Arena[]) {
    if (JSON.stringify(arenas) === JSON.stringify(expected)) return
    expected = arenas
    void warmAhead()
}

async function expectedScenes() {
    const scenes: Scene[] = []
    for (const { theme = wantedTheme, map = room.currentMap() } of expected) {
        if (theme === activeTheme.id && map === room.currentMap()) continue
        void preloadNavGraph(map)
        const text = await loadMapText(map)
        if (text) scenes.push({ themeId: theme, text })
    }
    return scenes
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

function sayFragLinkFailed() {
    forgetFragLink()
    toast('This frag link is damaged or too old to play')
}

function returnToMatch() {
    simEvents.forgetItems()
    if (!network.isActive()) {
        sim.sync()
        simEvents.read(sim.rows)
    }
    Render.setHudVisible(!demo.active)
}

function endDemo() {
    if (!demo.active) return
    demo.active = false
    recap.close()
    setAutopilotEnabled(false)
    Render.setHudVisible(true)
    Render.setCameraFollow(false)
    if (localMode === 'quick') startQuickMatch()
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
    if (localMode === 'quick' && !network.isActive()) Match.setReady(true)
    afterReset()
    Sound.matchStart()
}

function setMode(mode: string) {
    if (network.isActive()) Match.setMode(mode)
    else setLocalMode(mode)
    afterReset()
    syncUrl({ mode })
}

function setLocalMode(mode: string) {
    localMode = mode
    if (mode === 'quick' && demo.active) Match.setMode('practice')
    else if (mode === 'quick') startQuickMatch()
    else Match.setMode(mode)
}

function startQuickMatch() {
    if (BotManager.getBots().length === 0) return Match.setMode('practice')
    Match.setMode(QUICK_MATCH.mode, QUICK_MATCH.limits)
    Match.setReady(true)
}

function afterReset() {
    if (!sim.takeReset()) return
    Projectiles.clear()
    simEvents.forgetItems()
    simEvents.read(sim.rows)
    BotManager.reset()
    if (autopilot.enabled) autopilot.controller.reset()
}

function visiblePlayers() {
    if (!network.isActive()) return BotManager.getAllPlayers()
    const others = network.getRemotePlayers()
    onlinePlayers.length = others.length + 1
    onlinePlayers[0] = localPlayer
    for (let i = 0; i < others.length; i++) onlinePlayers[i + 1] = others[i]
    return onlinePlayers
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
    const cues = watchTerrain(players, performance.now())
    for (let i = 0; i < cues.length; i++) {
        Render.playTerrainCue(cues[i])
        Sound.terrain(cues[i])
    }
    Sound.frame(players, Projectiles.getAll(), Physics.getTickMs())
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

function gameLoop(timestamp: number) {
    requestAnimationFrame(gameLoop)
    const player = localPlayer
    holdClock(Match.paused && !network.isActive())
    if (network.isActive()) {
        stepNetworkFrame(timestamp, player)
        return
    }

    if (replayScreen.active) return replayScreen.frame(timestamp)

    if (Match.paused) {
        Physics.hold(slowMotionTime(timestamp))
        Render.renderGame(player, BotManager.getBots())
        playFrameSounds(BotManager.getAllPlayers())
        return
    }

    const players = BotManager.getAllPlayers()
    for (let i = 0; i < players.length; i++) players[i].prevAimAngle = players[i].aimAngle

    if (!autopilot.enabled) readHumanInput(player)
    if (Match.frozen) clearInputFrame(player.input)
    applyMovementInput(player, player.input)
    player.input.pitchDelta = 0
    const steps = Physics.consumeTicks(slowMotionTime(timestamp))
    for (let i = 0; i < steps; i++) stepLocalTick(player)

    Match.dress(players)
    Render.renderGame(player, BotManager.getBots())
    playFrameSounds(players)
}

function stepLocalTick(player: Player) {
    BotManager.update()
    const players = BotManager.getAllPlayers()
    if (autopilot.enabled) autopilot.controller.update(players)
    if (Match.frozen) for (const p of players) clearInputFrame(p.input)
    if (player.input.fire && !player.dead && player.ammo[player.currentWeapon] === 0) {
        Sound.dryFire(player)
    }
    sim.step()
    simEvents.read(sim.rows)
    Match.advance(Physics.getTickMs())
    afterReset()
    recorder?.capture(players, (p) => p !== localPlayer)
}

function stepNetworkFrame(timestamp: number, player: Player) {
    player.prevAimAngle = player.aimAngle
    if (autopilot.enabled) stepAutopilot(timestamp, visiblePlayers())
    else readHumanInput(player)
    applyMovementInput(player, player.input)
    player.input.pitchDelta = 0

    const steps = Physics.consumeTicks(timestamp)
    network.step(steps)
    room.stepBots(timestamp, steps)

    const players = visiblePlayers()
    for (let i = 0; i < players.length; i++)
        players[i].decayVisualCorrection(timestamp - lastFrameAt)
    lastFrameAt = timestamp

    netStats.update(timestamp)
    if (replayScreen.active) return replayScreen.frame(timestamp)
    Match.dress(players)
    Render.renderGame(player, getRemoteBotWrappers(network.getRemotePlayers()))
    playFrameSounds(players)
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
            onlineResets = -1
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
                    void warmAhead()
                }
            }
        },
        onTick: applyOnlineTick,
        onPlayerLeft: (playerId) => {
            Render.cleanupBotSprite(playerId)
        },
    })
}

function applyOnlineTick(replica: Replica) {
    if (replica.resets() !== onlineResets) {
        onlineResets = replica.resets()
        simEvents.forgetItems()
    }
    if (replayScreen.active) return void replica.rows.write_events()
    simEvents.read(replica.rows)
}

function syncTickRate(tickRate: number) {
    const hz = Number(tickRate)
    if (!Number.isFinite(hz) || hz <= 0) return
    Physics.setTickRateHz(hz)
}

function setAutopilotEnabled(enabled: boolean, level = autopilot.level) {
    autopilot.enabled = enabled
    autopilot.level = level
    autopilot.controller = new Bot({ level, player: localPlayer })
    if (!enabled) autopilot.controller.clearInputs()
}
