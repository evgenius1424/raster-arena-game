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
const fpsMeter = new URLSearchParams(location.search).get('fps') === '1' ? createFpsMeter() : null

stage.addChild(hud.container)
if (fpsMeter) stage.addChild(fpsMeter.text)
initCamera({ renderer, world, hud, backdrop, theme })
addEventListener('resize', recalcCamera)

export const Render = {
    initSprites,
    setSceneReady,
    renderGame,
    setNetDebugOverlay,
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
    fpsMeter?.tick(cpu, performance.now() - started - cpu)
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
