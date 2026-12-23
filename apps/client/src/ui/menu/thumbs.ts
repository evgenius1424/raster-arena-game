import { getTheme, listThemes } from '../../themes'
import { blankCanvas } from '../../themes/canvas'
import type { Art, Point } from '../../themes/types'
import { refresh } from './store'
import { SCENE, drawMapThumb, drawThemeThumb } from './thumbArt'

type Job = { kind: 'map' | 'theme'; args: string[] }

export const BLANK_THUMB =
    'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='

const PAINTERS = { map: drawMapThumb, theme: drawThemeThumb } as const
const FIGURE = { density: 6, scale: 0.72, x: 150, y: 164, sway: 0.22 }
const cache = new Map<string, string>()
let worker: Worker | null = null
let broken = typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined'

export function mapThumb(mapId: string, themeId: string) {
    return painted({ kind: 'map', args: [mapId, themeId] })
}

export function themeThumb(themeId: string) {
    return painted({ kind: 'theme', args: [themeId] })
}

export function warmThemeThumbs() {
    if (!broken) for (const theme of listThemes()) themeThumb(theme.id)
}

export function lookThumb(look: number, skin: string, themeId: string) {
    return cached(`look:${look}:${skin}:${themeId}`, () => {
        const canvas = blankCanvas(SCENE.w, SCENE.h)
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

function painted(job: Job) {
    const key = [job.kind, ...job.args].join(':')
    if (broken) return cached(key, () => paint(job))
    const hit = cache.get(key)
    if (hit) return hit
    cache.set(key, BLANK_THUMB)
    worker ??= startWorker()
    worker.postMessage({ key, thumb: job })
    return BLANK_THUMB
}

function paint({ kind, args }: Job) {
    return (PAINTERS[kind] as (...args: string[]) => HTMLCanvasElement)(...args)
}

function startWorker() {
    const started = new Worker(new URL('../../render/bakeWorker.js', import.meta.url), {
        type: 'module',
    })
    started.onmessage = ({ data: { key, blob, error } }) => {
        if (error) return paintHere()
        cache.set(key, URL.createObjectURL(blob))
        refresh()
    }
    started.onerror = paintHere
    return started
}

function paintHere() {
    broken = true
    worker?.terminate()
    for (const [key, url] of cache) if (url === BLANK_THUMB) cache.delete(key)
    refresh()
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

function cached(key: string, draw: () => HTMLCanvasElement) {
    const hit = cache.get(key)
    if (hit) return hit
    const url = draw().toDataURL('image/webp', 0.9)
    cache.set(key, url)
    return url
}
