import { getTheme, type MapGrid, type TileTeam } from '../../themes'
import crucibleMap from '/maps/crucible.txt?raw'
import spireMap from '/maps/spire.txt?raw'

const SOURCES: Record<string, string> = { crucible: crucibleMap, spire: spireMap }
const TEAMS: Record<string, TileTeam> = { 0: 'neutral', 1: 'red', 2: 'blue' }
const TILE = { w: 32, h: 16 }
const MAP_WIDTH = 256
const SCENE = { w: 288, h: 216, tiles: 5, col: 6, row: 9, density: 2 }
const HERO_WEAPON = 4
const cache = new Map<string, string>()

export function mapThumb(mapId: string, themeId: string) {
    return cached(`map:${mapId}:${themeId}`, () => {
        const map = bake(mapId, themeId, 1)
        const canvas = surface(MAP_WIDTH, Math.round((MAP_WIDTH * map.height) / map.width))
        const g = canvas.getContext('2d')!
        g.imageSmoothingQuality = 'high'
        g.drawImage(map, 0, 0, canvas.width, canvas.height)
        return canvas
    })
}

export function themeThumb(themeId: string) {
    return cached(`theme:${themeId}`, () => {
        const map = bake('crucible', themeId, SCENE.density)
        const canvas = surface(SCENE.w, SCENE.h)
        const g = canvas.getContext('2d')!
        const cell = TILE.w * SCENE.density
        const width = SCENE.tiles * cell
        const height = (width * SCENE.h) / SCENE.w
        const top = SCENE.row * TILE.h * SCENE.density
        g.imageSmoothingQuality = 'high'
        g.drawImage(map, SCENE.col * cell, top, width, height, 0, 0, SCENE.w, SCENE.h)
        drawHero(g, themeId)
        return canvas
    })
}

function drawHero(g: CanvasRenderingContext2D, themeId: string) {
    const theme = getTheme(themeId)
    const art = theme.weapon(HERO_WEAPON, 4).canvas
    const scale = Math.min((SCENE.w * 0.66) / art.width, (SCENE.h * 0.5) / art.height)
    const color = theme.fx.muzzle[HERO_WEAPON]?.color ?? theme.ui.accent
    const glow = g.createRadialGradient(SCENE.w / 2, SCENE.h / 2, 0, SCENE.w / 2, SCENE.h / 2, 110)
    glow.addColorStop(0, css(color, 0.5))
    glow.addColorStop(1, css(color, 0))
    g.fillStyle = 'rgba(0, 0, 0, 0.3)'
    g.fillRect(0, 0, SCENE.w, SCENE.h)
    g.fillStyle = glow
    g.fillRect(0, 0, SCENE.w, SCENE.h)
    g.translate(SCENE.w / 2, SCENE.h / 2)
    g.rotate(-0.16)
    g.scale(scale, scale)
    g.drawImage(art, -art.width / 2, -art.height / 2)
}

function bake(mapId: string, themeId: string, density: number) {
    return getTheme(themeId).bakeMap(parseGrid(SOURCES[mapId] ?? crucibleMap), 7, density)
}

function parseGrid(text: string): MapGrid {
    const lines = text.replaceAll('\r', '').replace(/\n+$/, '').split('\n')
    const cols = Math.max(...lines.map((line) => line.length))
    const team = (col: number, row: number) => TEAMS[lines[row]?.[col] ?? ''] ?? null
    const inside = (col: number, row: number) =>
        col >= 0 && row >= 0 && col < cols && row < lines.length
    return {
        cols,
        rows: lines.length,
        tileW: TILE.w,
        tileH: TILE.h,
        solid: (col, row) => !inside(col, row) || team(col, row) !== null,
        team,
    }
}

function cached(key: string, draw: () => HTMLCanvasElement) {
    const hit = cache.get(key)
    if (hit) return hit
    const url = draw().toDataURL('image/webp', 0.9)
    cache.set(key, url)
    return url
}

function surface(width: number, height: number) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return canvas
}

function css(color: number, alpha: number) {
    return `rgba(${(color >> 16) & 255}, ${(color >> 8) & 255}, ${color & 255}, ${alpha})`
}
