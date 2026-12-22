import { Container, Rectangle, Sprite, Texture } from 'pixi.js'
import { now } from './clock'
import { flightAt } from './flight'
import { quality } from './quality'
import { artSprite } from './textures'

const spot = { alpha: 0, x: 0, y: 0 }
let flights = []
let started = 0

export function mountFlyovers(layer, map, flyovers, baked) {
    for (const { sky, sprite } of flights) {
        sprite.destroy({ texture: true, textureSource: true })
        for (const cover of sky.removeChildren()) cover.destroy({ texture: true })
    }
    started = now()
    flights = flyovers.map((flyover) => {
        const sky = layer.addChildAt(new Container(), 1)
        const sprite = artSprite(flyover.art)
        sky.visible = false
        sky.addChild(sprite, ...platformsAcross(map, flyover, baked))
        return {
            ...flyover,
            sky,
            sprite,
            width: map.cols * map.tileW,
            margin: flyover.art.pivot.x,
        }
    })
}

export function drawFlyovers() {
    const time = now() - started
    for (const flight of flights) {
        flightAt(time, flight, flight.width, flight.margin, spot)
        flight.sky.visible = spot.alpha > 0 && quality.fx.props
        if (!flight.sky.visible) continue
        flight.sprite.position.set(spot.x, spot.y)
        flight.sprite.alpha = spot.alpha
    }
}

function platformsAcross(map, { art, y, bob }, baked) {
    const { tileW: w, tileH: h } = map
    const density = baked.width / (map.cols * w)
    const reach = bob + art.pivot.y
    const covers = []
    for (let row = Math.floor((y - reach) / h); row <= Math.floor((y + reach) / h); row++) {
        for (let from = 0; from < map.cols; from++) {
            if (!map.solid(from, row)) continue
            let to = from
            while (to + 1 < map.cols && map.solid(to + 1, row)) to++
            const area = [from * w, row * h, (to - from + 1) * w, h].map((v) => v * density)
            const frame = new Rectangle(...area)
            const cover = new Sprite(new Texture({ source: baked.source, frame }))
            cover.position.set(from * w, row * h)
            cover.scale.set(1 / density)
            covers.push(cover)
            from = to
        }
    }
    return covers
}
