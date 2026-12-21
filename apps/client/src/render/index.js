import { startLights } from './lights'
import { aimLine, backdrop, renderer, stage, theme, world } from './app'
import { createHUD, updateHUD } from './hud'
import {
    cleanupBotSprite,
    initPlayerSprites,
    refreshRigs,
    setPlayerColor,
    updateBotSprites,
    updatePlayerSprite,
    updateWeaponSprite,
} from './sprites'
import { renderMap, updateItemSprites } from './map'
import {
    addBulletImpact,
    addExplosion,
    addGauntletSpark,
    addRailShot,
    addShaftShot,
    renderEffects as renderFx,
} from './effects'
import { initCamera, recalcCamera, setCameraFollow, setCameraHud, updateCamera } from './camera'
import { createFpsMeter } from './hud'

export const frameTimings = { players: 0, effects: 0, camera: 0, hud: 0, draw: 0 }

let hud = createHUD()
const FPS_KEY = 'dev.fps'
const fpsMeter = createFpsMeter()

stage.addChild(hud.container)
fpsMeter.text.visible = readFpsFlag()
stage.addChild(fpsMeter.text)
initCamera({ renderer, world, hud, backdrop })
addEventListener('resize', recalcCamera)

export const Render = {
    initSprites,
    setSceneReady,
    setHudVisible,
    setCameraFollow,
    applyTheme,
    snapshot,
    renderGame,
    setNetDebugOverlay,
    isFpsMeterVisible,
    setFpsMeterVisible,
    renderMap,
    setPlayerColor,
    cleanupBotSprite,
    addRailShot,
    addShaftShot,
    addBulletImpact,
    addGauntletSpark,
    addExplosion,
}

function initSprites(player) {
    initPlayerSprites(player)
}

function setSceneReady(visible) {
    stage.visible = visible
    hud.container.visible = visible
}

function setHudVisible(visible) {
    hud.container.visible = visible
    aimLine.visible = visible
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
    renderMap()
}

function snapshot() {
    renderer.render(stage)
    const copy = document.createElement('canvas')
    copy.width = renderer.canvas.width
    copy.height = renderer.canvas.height
    copy.getContext('2d').drawImage(renderer.canvas, 0, 0)
    return copy
}

function renderGame(player, bots = []) {
    const started = performance.now()
    startLights(player)
    renderPlayers(player, bots)
    const players = performance.now()
    renderEffects(player)
    const effects = performance.now()
    updateCamera(player)
    const camera = performance.now()
    updateHUD(player, hud)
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

function setFpsMeterVisible(visible) {
    fpsMeter.text.visible = visible
    fpsMeter.reset()
    localStorage.setItem(FPS_KEY, visible ? '1' : '0')
}

function setNetDebugOverlay(text, visible) {
    hud.netDebug.visible = !!visible
    hud.netDebug.text = text ?? ''
}

function renderPlayers(player, bots) {
    updatePlayerSprite(player)
    updateWeaponSprite(player)
    updateBotSprites(bots)
}

function renderEffects(player) {
    updateItemSprites()
    renderFx(player)
}

function readFpsFlag() {
    const params = new URLSearchParams(location.search)
    if (params.has('bench')) return false
    const param = params.get('fps')
    if (param !== null) return param === '1'
    return localStorage.getItem(FPS_KEY) === '1'
}
