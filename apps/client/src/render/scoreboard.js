import { Container, Sprite } from 'pixi.js'
import { Match } from '../game/match'
import { scoreFace } from '../game/scoreFace'
import { theme } from './app'
import { now } from './clock'
import { canvasTexture } from './textures'

const REFRESH_MS = 50

let board = null

export function mountScoreboard(scoreboard, cover, density, place) {
    board?.sprite.texture.destroy(true)
    board = null
    if (!scoreboard) return
    const { x, y, width, height, depth } = scoreboard
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(width * density)
    canvas.height = Math.ceil(height * density)
    const sprite = new Sprite(canvasTexture(canvas))
    sprite.position.set(x, y)
    sprite.scale.set(1 / density)
    const layer = new Container()
    layer.addChild(sprite)
    place(layer, depth)
    board = {
        scoreboard,
        sprite,
        density,
        ctx: canvas.getContext('2d'),
        covers: cover ? solidsOver(cover, scoreboard) : [],
        shown: '',
        next: 0,
    }
}

export function drawScoreboard() {
    if (!board || now() < board.next) return
    board.next = now() + REFRESH_MS
    const face = scoreFace(Match.state, Match.standings())
    const key = JSON.stringify(face)
    if (key === board.shown) return
    board.shown = key
    const { ctx, density, scoreboard, covers, sprite } = board
    ctx.setTransform(density, 0, 0, density, 0, 0)
    ctx.clearRect(0, 0, scoreboard.width, scoreboard.height)
    theme.scoreFace(ctx, face)
    for (const area of covers) ctx.clearRect(...area)
    sprite.texture.source.update()
}

function solidsOver({ tileW, tileH, solid }, { x, y, width, height }) {
    const areas = []
    for (let row = Math.floor(y / tileH); row * tileH < y + height; row++)
        for (let col = Math.floor(x / tileW); col * tileW < x + width; col++)
            if (solid(col, row)) areas.push([col * tileW - x, row * tileH - y, tileW, tileH])
    return areas
}
