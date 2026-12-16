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
    addGauntletSpark,
    addExplosion,
    addRailShot,
    addShaftShot,
    renderAimLine,
    renderBulletImpacts,
    renderExplosions,
    renderGauntletSparks,
    renderProjectiles,
    renderRailShots,
    renderShaftShots,
    renderSmoke,
} from './effects'
import { initCamera, recalcCamera, updateCamera } from './camera'

const hud = createHUD()

stage.addChild(hud.container)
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
    renderPlayers(player, bots)
    renderEffects(player)
    updateCamera(player)
    updateHUD(player, hud)
    renderer.render(stage)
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
    renderSmoke()
    renderProjectiles()
    renderExplosions()
    renderRailShots()
    renderShaftShots()
    renderBulletImpacts()
    renderGauntletSparks()
    renderAimLine(player)
}
