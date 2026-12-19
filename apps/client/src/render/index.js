import { backdrop, renderer, stage, theme, world } from './app'
import { createHUD, updateHUD } from './hud'
import {
    cleanupBotSprite,
    initPlayerSprites,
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
import { initCamera, recalcCamera, updateCamera } from './camera'
import { createFpsMeter } from './hud'

const hud = createHUD()
const FPS_KEY = 'dev.fps'
const fpsMeter = createFpsMeter()

stage.addChild(hud.container)
fpsMeter.text.visible = readFpsFlag()
stage.addChild(fpsMeter.text)
initCamera({ renderer, world, hud, backdrop, theme })
addEventListener('resize', recalcCamera)

export const Render = {
    initSprites,
    setSceneReady,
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

function renderGame(player, bots = []) {
    const started = performance.now()
    renderPlayers(player, bots)
    renderEffects(player)
    updateCamera(player)
    updateHUD(player, hud)
    const cpu = performance.now() - started
    renderer.render(stage)
    if (fpsMeter.text.visible) fpsMeter.tick(cpu, performance.now() - started - cpu)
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
    const param = new URLSearchParams(location.search).get('fps')
    if (param !== null) return param === '1'
    return localStorage.getItem(FPS_KEY) === '1'
}
