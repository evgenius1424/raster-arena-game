import { startLights } from './lights'
import { backdrop, renderer, stage, theme, world } from './app'
import { createHUD, updateHUD } from './hud'
import {
    cleanupBotSprite,
    forgetRigs,
    initPlayerSprites,
    drawSprites,
    refreshRigs,
    updateSprites,
    type Remote,
} from './sprites'
import { shownRigs } from './inFight'
import { keepScenes, prepareScene, renderMap, updateItemSprites, warmScene } from './map'
import { drawWipe, wipe } from './wipe'
import {
    addBulletImpact,
    addExplosion,
    addGauntletSpark,
    addRailShot,
    holdBeam,
    renderEffects as renderFx,
    setReticleVisible,
} from './effects'
import {
    initCamera,
    recalcCamera,
    onDensityChange,
    setCameraFollow,
    setCameraHud,
    updateCamera,
} from './camera'
import { now } from './clock'
import { createFpsMeter } from './hud'
import { drawScenery } from './scenery'
import { cheer } from './stands'
import { stokeOven } from './oven'
import { playTerrainCue } from './terrain'
import { nameTags, refreshNameTags, updateNameTags } from './nameTags'
import type { Player } from '../game/player'
import { localStore } from '../core/storage'

export const frameTimings = { players: 0, effects: 0, camera: 0, hud: 0, draw: 0 }

let hud = createHUD()
const SPECTATE_AFTER_MS = 4500
let diedAt: number | null = null
const FPS_KEY = 'dev.fps'
const fpsMeter = createFpsMeter()

stage.addChild(nameTags, hud.container)
fpsMeter.text.visible = readFpsFlag()
stage.addChild(fpsMeter.text)
initCamera({ renderer, world, hud, backdrop })
addEventListener('resize', recalcCamera)

export const Render = {
    initSprites,
    setHudVisible,
    setCameraFollow,
    applyTheme,
    prepareScene,
    warmScene,
    keepScenes,
    onDensityChange,
    wipe,
    renderGame,
    setNetDebugOverlay,
    isFpsMeterVisible,
    setFpsMeterVisible,
    renderMap,
    cleanupBotSprite,
    forgetRigs,
    addRailShot,
    holdBeam,
    addBulletImpact,
    addGauntletSpark,
    addExplosion,
    cheer(level: number) {
        cheer(level)
        stokeOven(level)
    },
    playTerrainCue,
}

function initSprites(player: Player) {
    initPlayerSprites(player)
}

function setHudVisible(visible: boolean) {
    hud.container.visible = visible
    setReticleVisible(visible)
}

function applyTheme() {
    const visible = hud.container.visible
    const index = stage.getChildIndex(hud.container)
    hud.container.destroy({ children: true })
    hud = createHUD()
    hud.container.visible = visible
    stage.addChildAt(hud.container, index)
    setCameraHud(hud)
    renderer.background.color = theme.clearColor
    refreshRigs()
    refreshNameTags()
    renderMap()
}

function renderGame(player: Player, bots: Remote[] = []) {
    const started = performance.now()
    startLights(player)
    updateSprites(player, bots)
    const players = performance.now()
    renderEffects(player, bots)
    drawSprites()
    const effects = performance.now()
    updateCamera(cameraSubject(player, bots))
    drawScenery()
    if (hud.container.visible) updateNameTags(bots)
    else nameTags.visible = false
    const camera = performance.now()
    updateHUD(player, hud, shownRigs)
    drawWipe()
    const prepared = performance.now()
    renderer.render(stage)
    const drawn = performance.now()
    frameTimings.players = players - started
    frameTimings.effects = effects - players
    frameTimings.camera = camera - effects
    frameTimings.hud = prepared - camera
    frameTimings.draw = drawn - prepared
    if (fpsMeter.text.visible) fpsMeter.tick(prepared - started, frameTimings.draw)
}

function isFpsMeterVisible() {
    return fpsMeter.text.visible
}

function setFpsMeterVisible(visible: boolean) {
    fpsMeter.text.visible = visible
    fpsMeter.reset()
    localStore.setItem(FPS_KEY, visible ? '1' : '0')
}

function setNetDebugOverlay(text: string | null, visible: boolean) {
    hud.netDebug.visible = !!visible
    hud.netDebug.text = text ?? ''
}

function renderEffects(player: Player, bots: Remote[]) {
    updateItemSprites()
    renderFx(player, bots)
}

function cameraSubject(player: Player, bots: Remote[]) {
    if (!player.dead) {
        diedAt = null
        return player
    }
    diedAt ??= now()
    if (now() - diedAt < SPECTATE_AFTER_MS) return player
    for (let i = 0; i < bots.length; i++) if (!bots[i].player.dead) return bots[i].player
    return player
}

function readFpsFlag() {
    const params = new URLSearchParams(location.search)
    if (params.has('bench')) return false
    const param = params.get('fps')
    if (param !== null) return param === '1'
    return localStore.getItem(FPS_KEY) === '1'
}
