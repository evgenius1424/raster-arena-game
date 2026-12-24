import * as PIXI from 'pixi.js'
import { WeaponId } from '../core/weaponId'
import { Physics, PhysicsConstants } from '../game/physics'
import { renderer, theme, world } from './app'
import { now } from './clock'
import { particleCount } from './fx'
import { canvasTexture } from './textures'
import type { Player } from '../game/player'
import type { Point } from '../themes/types'
import type { Rig } from './rig'

export type Hud = ReturnType<typeof createHUD>

type Panel = PIXI.Container & { bg: PIXI.Graphics }

interface ShownValues {
    hp?: number
    armor?: number
    weapon?: number
    ammo?: number
    boost?: number
    fill?: number
}

interface TextStyle {
    weight?: PIXI.TextStyleFontWeight
    spacing?: number
    family?: string
}

const weaponTextures = new Map<string, PIXI.Texture>()
let ui = theme.ui
const HUD_FONT = 'ArenaSerif'
let atlasReady = false
const MARGIN = 20
const PANEL_W = 236
const PANEL_H = 100
const BAR_W = 196
const TALL_ART = 30
const ART_DENSITY = 4
const LOW_HEALTH = 25
const REVEAL_ALPHA = 0.45
const REVEAL_MS = 90
const REVEAL_REACH = 24

export function prepareInventory() {
    for (const id of Object.values(WeaponId)) renderer.texture.bind(weaponTexture(id))
}

export function createHUD() {
    ui = theme.ui
    if (theme.bakeCombatArt && !atlasReady) {
        // Scores, inventory and ammo change during a fight. Bake their alphabet once.
        PIXI.BitmapFont.install({
            name: HUD_FONT,
            style: {
                fontFamily: 'Georgia, serif',
                fontSize: 46,
                fontWeight: '700',
                fill: 0xffffff,
            },
            chars: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZs∞ -',
            resolution: 2,
            skipKerning: true,
        })
        atlasReady = true
    }
    const container = new PIXI.Container()
    const left = panelGroup()
    const right = panelGroup()
    const boost = panelGroup()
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
    const inventory = Array.from({ length: 9 }, (_, i) => {
        const slot = text(String(i + 1), 14, ui.text, { weight: '700' })
        slot.position.set(13 + i * 25, -24)
        slot.anchor.set(0.5, 0)
        return slot
    })
    right.addChild(weaponName, ammo, weaponArt, ...inventory)

    const boostLabel = text('', 14, ui.boost, { weight: '700', spacing: 3 })
    boostLabel.position.set(18, 10)
    const boostBar = new PIXI.Graphics()
    boostBar.position.set(18, 34)
    boost.addChild(boostLabel, boostBar)
    boost.visible = false

    container.addChild(left, right, boost, netDebug)

    const hud = {
        container,
        netDebug,
        left,
        right,
        boost,
        health,
        armor,
        weaponName,
        ammo,
        weaponArt,
        inventory,
        boostLabel,
        boostBar,
        last: {} as ShownValues,
        scale: 1,
        fadedAt: 0,
    }
    drawPanel(left.bg, PANEL_W, PANEL_H)
    drawPanel(right.bg, PANEL_W, PANEL_H)
    drawPanel(boost.bg, PANEL_W, 48)
    return hud
}

export function layoutHUD(hud: Hud, width: number, height: number) {
    const s = Math.min(1.4, Math.max(0.65, height / 1080))
    hud.scale = s
    for (const part of [hud.left, hud.right, hud.boost]) part.scale.set(s)
    hud.left.position.set(MARGIN * s, height - (MARGIN + PANEL_H) * s)
    hud.boost.position.set(MARGIN * s, height - (MARGIN + PANEL_H + 8 + 48) * s)
    hud.right.position.set(width - (MARGIN + PANEL_W) * s, height - (MARGIN + PANEL_H) * s)
    hud.netDebug.position.set(width - 20, 20)
    const res = renderer.resolution * s
    hud.container.children.forEach((c) => setTextResolution(c, res))
}

export function updateHUD(player: Player, hud: Hud, rigs: Rig[]) {
    if (hud.container.visible) revealPlayers(hud, rigs)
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
        const tall = hud.weaponArt.texture.height > TALL_ART * ART_DENSITY
        fitSprite(hud.weaponArt, 84, tall ? 46 : 30)
        hud.weaponArt.tint = 0xffffff
        for (let i = 0; i < hud.inventory.length; i++)
            hud.inventory[i].style.fill = i === weapon ? ui.accent : ui.text
    }
    if (last.ammo !== ammo) {
        last.ammo = ammo
        hud.ammo.text = ammo === -1 ? '∞' : String(ammo)
        hud.ammo.style.fill = ammo === 0 ? ui.danger : ui.text
    }

    for (let i = 0; i < hud.inventory.length; i++) {
        const slot = hud.inventory[i]
        slot.alpha = player.weapons[i] && player.ammo[i] !== 0 ? 1 : 0.28
    }

    const boostTicks = player.boosted ? player.boostTimer : 0
    hud.boost.visible = boostTicks > 0
    if (boostTicks > 0) {
        const secs = Math.ceil((boostTicks * Physics.getTickMs()) / 1000)
        if (last.boost !== secs) {
            last.boost = secs
            hud.boostLabel.text = `${theme.boostName}  ${secs}s`
        }
        const fill = Math.round((BAR_W * boostTicks) / PhysicsConstants.BOOST_DURATION)
        if (last.fill !== fill) {
            last.fill = fill
            drawBar(hud.boostBar, BAR_W, 4, fill / BAR_W, ui.boost)
        }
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
        reset,
        tick,
    }
    return meter

    function reset() {
        meter.frames = meter.worst = meter.cpu = meter.gpu = 0
        meter.last = meter.since = performance.now()
    }

    function tick(cpu: number, gpu: number) {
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
}

function panelGroup(): Panel {
    const group = Object.assign(new PIXI.Container(), { bg: new PIXI.Graphics() })
    group.addChild(group.bg)
    return group
}

function drawPanel(g: PIXI.Graphics, w: number, h: number) {
    g.clear()
    g.roundRect(0, 0, w, h, 10).fill({ color: ui.panel, alpha: 0.78 })
    g.roundRect(0, 0, w, h, 10).stroke({ width: 1, color: ui.panelEdge, alpha: 0.18 })
    g.roundRect(14, 0, w - 28, 2, 1).fill({ color: ui.panelEdge, alpha: 0.55 })
}

function drawBar(g: PIXI.Graphics, w: number, h: number, fraction: number, color: number) {
    const main = Math.max(0, Math.min(1, fraction))
    const extra = Math.max(0, Math.min(1, fraction - 1))
    g.clear()
    g.roundRect(0, 0, w, h, h / 2).fill({ color: 0x000000, alpha: 0.45 })
    if (main > 0) g.roundRect(0, 0, w * main, h, h / 2).fill({ color })
    if (extra > 0) g.roundRect(0, 0, w * extra, h, h / 2).fill({ color: 0xffffff, alpha: 0.55 })
}

function crossIcon(color: number) {
    const g = new PIXI.Graphics()
    g.roundRect(-3.5, -10, 7, 20, 2).fill({ color })
    g.roundRect(-10, -3.5, 20, 7, 2).fill({ color })
    return g
}

function shieldIcon(color: number) {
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

function text(
    value: string,
    size: number,
    color: number,
    { weight = '600', spacing = 0, family = ui.font }: TextStyle = {},
) {
    if (theme.bakeCombatArt && family === ui.font)
        return new PIXI.BitmapText({
            text: value,
            style: {
                fontFamily: HUD_FONT,
                fontSize: size,
                fill: color,
                letterSpacing: spacing,
            },
        })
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

function weaponTexture(id: number) {
    const key = `${theme.id}:${id}`
    let texture = weaponTextures.get(key)
    if (!texture) {
        texture = canvasTexture(theme.weapon(id, ART_DENSITY).canvas)
        weaponTextures.set(key, texture)
    }
    return texture
}

function fitSprite(sprite: PIXI.Sprite, w: number, h: number) {
    const tex = sprite.texture
    const k = Math.min(w / tex.width, h / tex.height)
    sprite.scale.set(k)
}

function setTextResolution(node: PIXI.Container, res: number) {
    if (node instanceof PIXI.Text) node.resolution = res
    for (const child of node.children ?? []) setTextResolution(child, res)
}

function revealPlayers(hud: Hud, rigs: Rig[]) {
    const time = now()
    const k = 1 - Math.exp(-Math.min(50, time - hud.fadedAt) / REVEAL_MS)
    hud.fadedAt = time
    reveal(hud.left, hud, rigs, k)
    reveal(hud.right, hud, rigs, k)
}

function reveal(panel: Panel, hud: Hud, rigs: Rig[], k: number) {
    let target = 1
    for (let i = 0; i < rigs.length; i++)
        if (!rigs[i].last?.dead && isBehind(rigs[i].pose, panel, hud)) target = REVEAL_ALPHA
    const step = (target - panel.alpha) * k
    panel.alpha = Math.abs(target - panel.alpha) < 0.002 ? target : panel.alpha + step
}

function isBehind(rig: Point, panel: Panel, hud: Hud) {
    const scale = world.scale.x
    const x = world.x + rig.x * scale
    const y = world.y + rig.y * scale
    const reach = REVEAL_REACH * scale
    return x > panel.x - reach && x < panel.x + PANEL_W * hud.scale + reach && y > panel.y - reach
}
