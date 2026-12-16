import * as PIXI from 'pixi.js'
import { renderer, theme } from './app'
import { particleCount } from './fx'
import { canvasTexture } from './textures'

const ui = theme.ui
const WEAPON_COUNT = 9
const MARGIN = 20
const PANEL_W = 236
const PANEL_H = 100
const SLOT_W = 168
const SLOT_H = 34
const SLOT_GAP = 4
const BAR_W = 196
const ART_DENSITY = 4
const LOW_HEALTH = 25

export function createHUD() {
    const container = new PIXI.Container()
    const left = panelGroup()
    const right = panelGroup()
    const strip = new PIXI.Container()
    const power = panelGroup()
    const netDebug = text('', 12, ui.accent, { family: 'monospace' })
    netDebug.anchor.set(1, 0)
    netDebug.visible = false

    const health = {
        icon: crossIcon(ui.health),
        value: text('100', 46, ui.text, { weight: '700' }),
        bar: new PIXI.Graphics(),
    }
    const armor = {
        icon: shieldIcon(ui.armor),
        value: text('0', 24, ui.text, { weight: '700' }),
        bar: new PIXI.Graphics(),
    }
    health.icon.position.set(22, 34)
    health.value.position.set(42, 8)
    health.bar.position.set(20, 62)
    armor.icon.position.set(22, 82)
    armor.value.position.set(42, 68)
    armor.bar.position.set(84, 80)
    left.addChild(health.icon, health.value, health.bar, armor.icon, armor.value, armor.bar)

    const weaponName = text('', 15, ui.dim, { weight: '600', spacing: 3 })
    weaponName.anchor.set(1, 0)
    weaponName.position.set(PANEL_W - 20, 14)
    const ammo = text('', 46, ui.text, { weight: '700' })
    ammo.anchor.set(1, 0)
    ammo.position.set(PANEL_W - 18, 32)
    const weaponArt = new PIXI.Sprite()
    weaponArt.anchor.set(0, 0.5)
    weaponArt.position.set(20, 62)
    right.addChild(weaponName, ammo, weaponArt)

    const slots = Array.from({ length: WEAPON_COUNT }, (_, id) => createSlot(id))
    slots.forEach((slot, i) => {
        slot.root.y = i * (SLOT_H + SLOT_GAP)
        strip.addChild(slot.root)
    })

    const powerLabel = text('', 14, ui.power, { weight: '700', spacing: 3 })
    powerLabel.position.set(18, 10)
    const powerBar = new PIXI.Graphics()
    powerBar.position.set(18, 34)
    power.addChild(powerLabel, powerBar)
    power.visible = false

    container.addChild(left, right, strip, power, netDebug)

    const hud = {
        container,
        netDebug,
        left,
        right,
        strip,
        power,
        health,
        armor,
        weaponName,
        ammo,
        weaponArt,
        slots,
        powerLabel,
        powerBar,
        last: {},
        scale: 1,
    }
    drawPanel(left.bg, PANEL_W, PANEL_H)
    drawPanel(right.bg, PANEL_W, PANEL_H)
    drawPanel(power.bg, PANEL_W, 48)
    return hud
}

export function layoutHUD(hud, width, height) {
    const s = Math.min(1.4, Math.max(0.65, height / 1080))
    hud.scale = s
    for (const part of [hud.left, hud.right, hud.strip, hud.power]) part.scale.set(s)
    hud.left.position.set(MARGIN * s, height - (MARGIN + PANEL_H) * s)
    hud.power.position.set(MARGIN * s, height - (MARGIN + PANEL_H + 8 + 48) * s)
    hud.right.position.set(width - (MARGIN + PANEL_W) * s, height - (MARGIN + PANEL_H) * s)
    const stripH = WEAPON_COUNT * (SLOT_H + SLOT_GAP) - SLOT_GAP
    hud.strip.position.set(
        width - (MARGIN + SLOT_W) * s,
        height - (MARGIN + PANEL_H + 12 + stripH) * s,
    )
    hud.netDebug.position.set(width - 20, 20)
    const res = renderer.resolution * s
    hud.container.children.forEach((c) => setTextResolution(c, res))
}

export function updateHUD(player, hud) {
    const hp = Math.max(0, player.health)
    const armor = Math.max(0, player.armor)
    const weapon = player.currentWeapon
    const ammo = player.ammo[weapon]
    const last = hud.last

    if (last.hp !== hp) {
        last.hp = hp
        hud.health.value.text = String(hp)
        hud.health.value.style.fill = hp <= LOW_HEALTH ? ui.danger : ui.text
        drawBar(hud.health.bar, BAR_W, 6, hp / 100, hp <= LOW_HEALTH ? ui.danger : ui.health)
    }
    if (last.armor !== armor) {
        last.armor = armor
        hud.armor.value.text = String(armor)
        drawBar(hud.armor.bar, BAR_W - 64, 4, armor / 100, ui.armor)
        const on = armor > 0 ? 1 : 0.35
        hud.armor.value.alpha = on
        hud.armor.icon.alpha = on
    }
    if (last.weapon !== weapon) {
        last.weapon = weapon
        hud.weaponName.text = theme.weaponName(weapon).toUpperCase()
        hud.weaponArt.texture = weaponTexture(weapon)
        fitSprite(hud.weaponArt, 84, 30)
        hud.weaponArt.tint = 0xffffff
    }
    if (last.ammo !== ammo) {
        last.ammo = ammo
        hud.ammo.text = ammo === -1 ? '∞' : String(ammo)
        hud.ammo.style.fill = ammo === 0 ? ui.danger : ui.text
    }

    for (let id = 0; id < WEAPON_COUNT; id++) {
        updateSlot(hud.slots[id], id === weapon, !!player.weapons[id], player.ammo[id])
    }

    const powerTicks = player.quadDamage ? player.quadTimer : 0
    hud.power.visible = powerTicks > 0
    if (powerTicks > 0) {
        const secs = Math.ceil((powerTicks * 16) / 1000)
        if (last.power !== secs) {
            last.power = secs
            hud.powerLabel.text = `OVERDRIVE  ${secs}s`
        }
        drawBar(hud.powerBar, BAR_W, 4, powerTicks / 900, ui.power)
    }
}

export function createFpsMeter() {
    const label = text('', 12, ui.accent, { family: 'monospace' })
    label.position.set(12, 10)
    const meter = {
        text: label,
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
        label.text = `${fps.toFixed(0)} fps · worst ${meter.worst.toFixed(1)} ms · scene ${(meter.cpu / n).toFixed(2)} ms · draw ${(meter.gpu / n).toFixed(2)} ms · ${particleCount()} particles`
        meter.cpu = 0
        meter.gpu = 0
        meter.frames = 0
        meter.worst = 0
        meter.since = now
    }
    return meter
}

function createSlot(id) {
    const root = new PIXI.Container()
    const bg = new PIXI.Graphics()
    const key = text(String(id + 1), 13, ui.dim, { weight: '700' })
    key.position.set(10, 9)
    const art = new PIXI.Sprite(weaponTexture(id))
    art.anchor.set(0.5)
    fitSprite(art, 84, 26)
    art.position.set(70, SLOT_H / 2)
    const ammo = text('', 15, ui.text, { weight: '700' })
    ammo.anchor.set(1, 0)
    ammo.position.set(SLOT_W - 10, 8)
    root.addChild(bg, key, art, ammo)
    return { root, bg, key, art, ammo, state: '' }
}

function updateSlot(slot, current, owned, ammo) {
    const empty = owned && ammo === 0
    const state = `${current}|${owned}|${ammo}`
    if (slot.state === state) return
    slot.state = state
    slot.ammo.text = !owned ? '' : ammo === -1 ? '∞' : String(ammo)
    slot.ammo.style.fill = empty ? ui.danger : current ? ui.accent : ui.text
    slot.key.style.fill = current ? ui.accent : ui.dim
    slot.root.alpha = !owned ? 0.28 : empty ? 0.55 : 1
    slot.bg.clear()
    slot.bg
        .roundRect(0, 0, SLOT_W, SLOT_H, 6)
        .fill({ color: ui.panel, alpha: current ? 0.92 : 0.6 })
    if (current) {
        slot.bg
            .roundRect(0, 0, SLOT_W, SLOT_H, 6)
            .stroke({ width: 1.5, color: ui.accent, alpha: 0.9 })
        slot.bg.roundRect(0, 6, 3, SLOT_H - 12, 1.5).fill({ color: ui.accent })
    } else {
        slot.bg
            .roundRect(0, 0, SLOT_W, SLOT_H, 6)
            .stroke({ width: 1, color: ui.panelEdge, alpha: 0.12 })
    }
}

function panelGroup() {
    const group = new PIXI.Container()
    group.bg = new PIXI.Graphics()
    group.addChild(group.bg)
    return group
}

function drawPanel(g, w, h) {
    g.clear()
    g.roundRect(0, 0, w, h, 10).fill({ color: ui.panel, alpha: 0.78 })
    g.roundRect(0, 0, w, h, 10).stroke({ width: 1, color: ui.panelEdge, alpha: 0.18 })
    g.roundRect(14, 0, w - 28, 2, 1).fill({ color: ui.panelEdge, alpha: 0.55 })
}

function drawBar(g, w, h, fraction, color) {
    const main = Math.max(0, Math.min(1, fraction))
    const extra = Math.max(0, Math.min(1, fraction - 1))
    g.clear()
    g.roundRect(0, 0, w, h, h / 2).fill({ color: 0x000000, alpha: 0.45 })
    if (main > 0) g.roundRect(0, 0, w * main, h, h / 2).fill({ color })
    if (extra > 0) g.roundRect(0, 0, w * extra, h, h / 2).fill({ color: 0xffffff, alpha: 0.55 })
}

function crossIcon(color) {
    const g = new PIXI.Graphics()
    g.roundRect(-3.5, -10, 7, 20, 2).fill({ color })
    g.roundRect(-10, -3.5, 20, 7, 2).fill({ color })
    return g
}

function shieldIcon(color) {
    const g = new PIXI.Graphics()
    g.moveTo(0, -8)
        .lineTo(7, -5)
        .lineTo(6, 3)
        .quadraticCurveTo(4, 7, 0, 9)
        .quadraticCurveTo(-4, 7, -6, 3)
        .lineTo(-7, -5)
        .closePath()
        .fill({ color })
    return g
}

function text(value, size, color, { weight = '600', spacing = 0, family = ui.font } = {}) {
    return new PIXI.Text({
        text: value,
        style: {
            fontFamily: family,
            fontSize: size,
            fontWeight: weight,
            fill: color,
            letterSpacing: spacing,
            dropShadow: { color: 0x000000, alpha: 0.6, blur: 3, distance: 1, angle: Math.PI / 2 },
        },
    })
}

function weaponTexture(id) {
    const cache = (weaponTexture.cache ??= new Map())
    if (!cache.has(id)) cache.set(id, canvasTexture(theme.weapon(id, ART_DENSITY).canvas))
    return cache.get(id)
}

function fitSprite(sprite, w, h) {
    const tex = sprite.texture
    const k = Math.min(w / tex.width, h / tex.height)
    sprite.scale.set(k)
}

function setTextResolution(node, res) {
    if (node instanceof PIXI.Text) node.resolution = res
    for (const child of node.children ?? []) setTextResolution(child, res)
}
