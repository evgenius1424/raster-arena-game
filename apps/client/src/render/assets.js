import * as PIXI from 'pixi.js'
import { getWeaponTexture } from './rig'

const ITEM_PATHS = {
    health5: '/assets/items/health5.png',
    health25: '/assets/items/health25.png',
    health50: '/assets/items/health50.png',
    health100: '/assets/items/health100.png',
    armor50: '/assets/items/armor50.png',
    armor100: '/assets/items/armor100.png',
    quad: '/assets/items/quad.png',
}

const textures = {}

export async function loadAssets() {
    textures.explosion = genExplosionTexture()
    textures.smoke = genSmokeTexture()
    textures.projectiles = {
        rocket: genProjectileTexture('rocket'),
        plasma: genProjectileTexture('plasma'),
        grenade: genProjectileTexture('grenade'),
        bfg: genProjectileTexture('bfg'),
    }

    textures.itemIcons = await loadIconMap(ITEM_PATHS)

    return textures
}

export const getTexture = (name) => textures[name]
export const getProjectileTexture = (type) =>
    textures.projectiles?.[type] ?? textures.projectiles?.rocket
export const getWeaponIcon = (id) => getWeaponTexture(id)
export const getItemIcon = (id) => textures.itemIcons?.[id] ?? null

export async function ensureModelLoaded() {}

async function loadIconMap(paths) {
    const icons = {}
    await Promise.all(
        Object.entries(paths).map(async ([id, path]) => {
            try {
                icons[id] = await PIXI.Assets.load(path)
            } catch {
                icons[id] = null
            }
        }),
    )
    return icons
}

function createCanvas(w, h) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    return { canvas, ctx: canvas.getContext('2d') }
}

function genExplosionTexture() {
    const { canvas, ctx } = createCanvas(32, 32)

    const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16)
    gradient.addColorStop(0, '#ffffff')
    gradient.addColorStop(0.2, '#ffff00')
    gradient.addColorStop(0.5, '#ff6600')
    gradient.addColorStop(1, 'rgba(255,0,0,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 32, 32)

    ctx.fillStyle = '#ffffff'
    ctx.globalAlpha = 0.7
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2
        ctx.beginPath()
        ctx.arc(16 + Math.cos(angle) * 8, 16 + Math.sin(angle) * 8, 2, 0, Math.PI * 2)
        ctx.fill()
    }

    return PIXI.Texture.from(canvas)
}

function genProjectileTexture(type) {
    const generators = {
        rocket() {
            const { canvas, ctx } = createCanvas(16, 8)
            ctx.fillStyle = '#9aa3ad'
            ctx.beginPath()
            ctx.moveTo(16, 4)
            ctx.lineTo(4, 0)
            ctx.lineTo(0, 0)
            ctx.lineTo(0, 8)
            ctx.lineTo(4, 8)
            ctx.closePath()
            ctx.fill()
            ctx.fillStyle = '#6f7781'
            ctx.fillRect(4, 1, 8, 6)
            ctx.fillStyle = '#cfd5db'
            ctx.fillRect(5, 2, 7, 2)
            ctx.fillStyle = '#5a616b'
            ctx.fillRect(2, 1, 2, 6)
            ctx.fillStyle = '#dfe4ea'
            ctx.globalAlpha = 0.7
            ctx.fillRect(12, 2, 3, 2)
            return canvas
        },
        plasma() {
            const { canvas, ctx } = createCanvas(12, 12)
            const g = ctx.createRadialGradient(6, 6, 0, 6, 6, 6)
            g.addColorStop(0, '#ffffff')
            g.addColorStop(0.3, '#00ffff')
            g.addColorStop(1, 'rgba(0,255,255,0)')
            ctx.fillStyle = g
            ctx.fillRect(0, 0, 12, 12)
            return canvas
        },
        grenade() {
            const { canvas, ctx } = createCanvas(10, 10)
            ctx.fillStyle = '#666666'
            ctx.beginPath()
            ctx.arc(5, 5, 4, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#888888'
            ctx.beginPath()
            ctx.arc(4, 4, 2, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#444444'
            ctx.fillRect(4, 0, 2, 2)
            return canvas
        },
        bfg() {
            const { canvas, ctx } = createCanvas(24, 24)
            const g = ctx.createRadialGradient(12, 12, 0, 12, 12, 12)
            g.addColorStop(0, '#ffffff')
            g.addColorStop(0.2, '#00ff00')
            g.addColorStop(0.6, '#00aa00')
            g.addColorStop(1, 'rgba(0,255,0,0)')
            ctx.fillStyle = g
            ctx.fillRect(0, 0, 24, 24)
            return canvas
        },
    }

    const gen = generators[type]
    if (gen) return PIXI.Texture.from(gen())

    const { canvas, ctx } = createCanvas(8, 8)
    ctx.fillStyle = '#ff0000'
    ctx.beginPath()
    ctx.arc(4, 4, 3, 0, Math.PI * 2)
    ctx.fill()
    return PIXI.Texture.from(canvas)
}

function genSmokeTexture() {
    const { canvas, ctx } = createCanvas(24, 24)
    const g = ctx.createRadialGradient(12, 12, 0, 12, 12, 12)
    g.addColorStop(0, 'rgba(255,255,255,0.8)')
    g.addColorStop(0.6, 'rgba(220,220,220,0.5)')
    g.addColorStop(1, 'rgba(200,200,200,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 24, 24)
    return PIXI.Texture.from(canvas)
}

function clamp(v, min = 0, max = 255) {
    return v < min ? min : v > max ? max : v
}
