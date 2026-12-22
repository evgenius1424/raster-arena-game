import { getTheme, type MapGrid, type TileTeam } from '../../themes'
import { tileFromChar } from '../../game/map'
import { findTerrain } from '../../game/terrain'
import { paintTerrain } from '../../themes/terrain'
import type { Art, Point } from '../../themes/types'
import bornagainMap from '/maps/bornagain.txt?raw'
import calderaMap from '/maps/caldera.txt?raw'
import crucibleMap from '/maps/crucible.txt?raw'
import facecontrolMap from '/maps/facecontrol.txt?raw'
import overlookMap from '/maps/overlook.txt?raw'
import spireMap from '/maps/spire.txt?raw'

const SOURCES: Record<string, string> = {
    crucible: crucibleMap,
    spire: spireMap,
    bornagain: bornagainMap,
    facecontrol: facecontrolMap,
    overlook: overlookMap,
    caldera: calderaMap,
}
const TEAMS: Record<string, TileTeam> = { 0: 'neutral', 1: 'red', 2: 'blue' }
const TILE = { w: 32, h: 16 }
const MAP_WIDTH = 256
const SCENE = { w: 288, h: 216, tiles: 5, col: 6, row: 9, density: 2 }
const HERO_WEAPON = 4
const FIGURE = { density: 6, scale: 0.72, x: 150, y: 164, sway: 0.22 }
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

export function lookThumb(look: number, skin: string, themeId: string) {
    return cached(`look:${look}:${skin}:${themeId}`, () => {
        const canvas = surface(SCENE.w, SCENE.h)
        const g = canvas.getContext('2d')!
        const glow = g.createLinearGradient(0, 0, 0, SCENE.h)
        glow.addColorStop(0, '#5b6675')
        glow.addColorStop(1, '#2a303b')
        g.fillStyle = glow
        g.fillRect(0, 0, SCENE.w, SCENE.h)
        drawFigure(g, themeId, look, skin)
        return canvas
    })
}

function drawFigure(g: CanvasRenderingContext2D, themeId: string, look: number, skin: string) {
    const theme = getTheme(themeId)
    const { sizes } = theme
    const art = theme.character(theme.skinColor(skin), look, 0, FIGURE.density)
    const head = { x: 0, y: -sizes.torso - sizes.neck }
    const shoulder = { x: 1, y: 1 - sizes.torso }
    const limb = (upper: Art, lower: Art, x: number, y: number, length: number, bend: number) => {
        place(g, upper, { x, y }, bend)
        const elbow = { x: x - Math.sin(bend) * length, y: y + Math.cos(bend) * length }
        place(g, lower, elbow, bend / 3)
    }
    g.imageSmoothingQuality = 'high'
    g.translate(FIGURE.x, FIGURE.y)
    g.scale(FIGURE.scale * FIGURE.density, FIGURE.scale * FIGURE.density)
    limb(art.thigh, art.shin, -2, 0, sizes.thigh, 0.12)
    if (art.gear?.at) place(g, art.gear, art.gear.at, FIGURE.sway)
    else if (art.gear) place(g, art.gear, { x: -4, y: -3 }, FIGURE.sway / 2)
    place(g, art.torso, { x: 0, y: 0 }, 0)
    limb(art.thigh, art.shin, 2, 0, sizes.thigh, -0.1)
    if (art.hair?.at && art.hairTip?.at) {
        const root = { x: head.x + art.hair.at.x, y: head.y + art.hair.at.y }
        const { y: length } = art.hairTip.at
        const end = {
            x: root.x - Math.sin(FIGURE.sway) * length,
            y: root.y + Math.cos(FIGURE.sway) * length,
        }
        place(g, art.hairTip, end, FIGURE.sway * 2)
        place(g, art.hair, root, FIGURE.sway)
    }
    place(g, art.head, head, 0)
    limb(art.upperArm, art.foreArm, shoulder.x, shoulder.y, sizes.upperArm, -0.15)
}

function place(g: CanvasRenderingContext2D, art: Art, at: Point, angle: number) {
    g.save()
    g.translate(at.x, at.y)
    g.rotate(angle)
    const width = art.canvas.width / art.density
    const height = art.canvas.height / art.density
    g.drawImage(art.canvas, -art.pivot.x, -art.pivot.y, width, height)
    g.restore()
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
    const theme = getTheme(themeId)
    const grid = parseGrid(SOURCES[mapId] ?? crucibleMap)
    const canvas = theme.bakeMap(grid, 7, density)
    paintTerrain(
        canvas.getContext('2d')!,
        findTerrain({ ...grid, tile: grid.tile! }),
        theme.terrain,
        density,
    )
    return canvas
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
        tile: (col, row) => tileFromChar(lines[row]?.[col] ?? ' '),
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
