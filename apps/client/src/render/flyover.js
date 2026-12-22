import { Graphics } from 'pixi.js'
import { sky } from './app'
import { now } from './clock'
import { flightAt } from './flight'
import { quality } from './quality'
import { artSprite } from './textures'

const spot = { visible: false, x: 0, y: 0, tilt: 0 }
let flight = null
let started = 0

export function mountFlyover(map, flyover) {
    if (flight) {
        sky.mask = null
        flight.window.destroy()
        flight.sprite.destroy({ texture: true, textureSource: true })
    }
    flight = null
    sky.visible = false
    if (!flyover) return
    const sprite = artSprite(flyover.art)
    const window = openCells(map)
    sky.addChild(sprite, window)
    sky.mask = window
    started = now()
    flight = {
        ...flyover,
        sprite,
        window,
        width: map.cols * map.tileW,
        margin: flyover.art.pivot.x,
    }
}

export function drawFlyover() {
    if (!flight) return
    flightAt(now() - started, flight, flight.width, flight.margin, spot)
    sky.visible = spot.visible && quality.fx.props
    if (!sky.visible) return
    flight.sprite.position.set(spot.x, spot.y)
    flight.sprite.rotation = spot.tilt
}

function openCells(map) {
    const { tileW: w, tileH: h } = map
    const cells = new Graphics()
    for (let row = 0; row < map.rows; row++) {
        for (let from = 0; from < map.cols; from++) {
            if (map.solid(from, row)) continue
            let to = from
            while (to + 1 < map.cols && !map.solid(to + 1, row)) to++
            cells.rect(from * w, row * h, (to - from + 1) * w, h)
            from = to
        }
    }
    return cells.fill(0xffffff)
}
