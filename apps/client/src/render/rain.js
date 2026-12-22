import { openFloors } from '../themes/grid'
import { weatherRandom } from './random'

const RAIN_SPEED = { minSpeed: 0.11, maxSpeed: 0.17 }

export function rainPaths(map, seed, style) {
    const random = weatherRandom(seed)
    const paths = []
    for (let i = 0; i < style.amount * 8 && paths.length < style.amount; i++) {
        const x = random() * map.cols * map.tileW
        const path = traceDrop(map, x, style.slant, style.snow?.sway)
        if (!path) continue
        const { minSpeed, maxSpeed } = style.snow ?? RAIN_SPEED
        const speed = minSpeed + random() * (maxSpeed - minSpeed)
        const duration = (path.end - path.start) / speed
        const period = duration + style.splashMs + random() * 900
        paths.push({
            ...path,
            duration,
            period,
            offset: random() * period,
            length: 3 + random() * 3,
            alpha: 0.16 + random() * 0.16,
            color: paths.length % 3 === 0 ? style.shade : style.color,
            angle: -Math.atan(style.slant),
        })
    }
    return paths
}

export function traceDrop(map, x, slant, sway = 0) {
    const { tileW: w, tileH: h } = map
    const floors = openFloors(map)
    const reach = 0.55 + sway
    const col = Math.floor(x / w)
    if (!(floors[col] >= 0)) return
    let row = 0
    while (map.solid(col, row)) row++
    const start = row * h
    for (; row < map.rows; row++) {
        const left = x + slant * (row * h - start)
        const right = left + slant * h
        const first = Math.floor((Math.min(left, right) - reach) / w)
        const last = Math.floor((Math.max(left, right) + reach) / w)
        for (let c = first; c <= last; c++) {
            if (c < 0 || c >= map.cols || row >= floors[c] || map.solid(c, row)) return
        }
        const target = Math.floor(right / w)
        if (floors[target] === row + 1) return { x, start, end: (row + 1) * h, slant }
    }
}

export function sampleFlake(path, time, sway, out) {
    sampleDrop(path, time, out)
    const k = (out.y - path.start) / (path.end - path.start)
    out.x += sway * Math.sin(Math.PI * k) * Math.sin(out.y * 0.035 + path.offset)
}

export function sampleDrop(path, time, out) {
    const t = (time + path.offset) % path.period
    const travel = (path.end - path.start) * Math.min(1, t / path.duration)
    out.x = path.x + path.slant * travel
    out.y = path.start + travel
    out.age = t - path.duration
    out.length = Math.min(path.length, travel)
}
