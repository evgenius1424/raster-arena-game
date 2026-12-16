import * as PIXI from 'pixi.js'
import { theme } from './app'
import { particleCount } from './fx'

const HEALTH_THRESHOLDS = [
    { min: 100, color: 0x00aaff },
    { min: 50, color: 0x00ff00 },
    { min: 25, color: 0xffff00 },
    { min: 0, color: 0xff0000 },
]

const STYLES = {
    health: {
        fontFamily: 'Arial',
        fontSize: 32,
        fontWeight: 'bold',
        fill: 0x00ff00,
        stroke: { color: 0x000000, width: 3 },
    },
    armor: {
        fontFamily: 'Arial',
        fontSize: 24,
        fontWeight: 'bold',
        fill: 0xffff00,
        stroke: { color: 0x000000, width: 2 },
    },
    weapon: {
        fontFamily: 'Arial',
        fontSize: 20,
        fill: 0xffffff,
        stroke: { color: 0x000000, width: 2 },
    },
    ammo: {
        fontFamily: 'Arial',
        fontSize: 28,
        fontWeight: 'bold',
        fill: 0xffffff,
        stroke: { color: 0x000000, width: 2 },
    },
    netDebug: {
        fontFamily: 'monospace',
        fontSize: 12,
        fill: 0xa8e6ff,
        stroke: { color: 0x000000, width: 2 },
    },
}

export function createFpsMeter() {
    const text = createText('', STYLES.netDebug, { x: 12 })
    text.y = 10
    const meter = {
        text,
        frames: 0,
        worst: 0,
        cpu: 0,
        gpu: 0,
        last: performance.now(),
        since: performance.now(),
    }
    meter.tick = (cpu, gpu) => {
        const now = performance.now()
        meter.cpu += cpu
        meter.gpu += gpu
        meter.worst = Math.max(meter.worst, now - meter.last)
        meter.last = now
        meter.frames++
        if (now - meter.since < 500) return
        const fps = (meter.frames * 1000) / (now - meter.since)
        const n = meter.frames
        text.text = `${fps.toFixed(0)} fps · worst ${meter.worst.toFixed(1)} ms · scene ${(meter.cpu / n).toFixed(2)} ms · draw ${(meter.gpu / n).toFixed(2)} ms · ${particleCount()} particles`
        meter.cpu = 0
        meter.gpu = 0
        meter.frames = 0
        meter.worst = 0
        meter.since = now
    }
    return meter
}

export function createHUD() {
    const container = new PIXI.Container()

    const health = createText('100', STYLES.health, { x: 20 })
    const armor = createText('0', STYLES.armor, { x: 20 })
    const weapon = createText('', STYLES.weapon, { anchorX: 1 })
    const ammo = createText('100', STYLES.ammo, { anchorX: 1 })
    const netDebug = createText('', STYLES.netDebug, { anchorX: 1 })
    netDebug.visible = false

    container.addChild(health, armor, weapon, ammo, netDebug)
    return { container, health, armor, weapon, ammo, netDebug }
}

export function updateHUD(player, hud) {
    const hp = Math.max(0, player.health)
    hud.health.text = hp.toString()
    hud.health.style.fill = getHealthColor(hp)

    hud.armor.text = player.armor.toString()
    hud.armor.visible = player.armor > 0

    hud.weapon.text = theme.weaponName(player.currentWeapon)

    const ammo = player.ammo[player.currentWeapon]
    hud.ammo.text = ammo === -1 ? '∞' : ammo.toString()
}

function createText(text, style, { x = 0, y = 0, anchorX = 0, anchorY = 0 } = {}) {
    const t = new PIXI.Text({ text, style })
    t.x = x
    t.y = y
    t.anchor.set(anchorX, anchorY)
    return t
}

function getHealthColor(hp) {
    for (const { min, color } of HEALTH_THRESHOLDS) {
        if (hp > min) return color
    }
    return HEALTH_THRESHOLDS.at(-1).color
}
