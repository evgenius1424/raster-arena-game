import { readFile, writeFile } from 'node:fs/promises'
import { listThemes } from '../src/themes'
import { inPages, openScene, serveGame } from './scenes'

const OUT = new URL('../src/loader/glows.json', import.meta.url)
const VIEW = { viewport: { width: 1280, height: 720 } }
const SHOTS = 5
const SHOT_GAP_FRAMES = 54

interface Glow {
    ground: string
    image: string
}

const themes = listThemes()
const asked = process.argv.slice(2)
const unknown = asked.filter((id) => !themes.some((theme) => theme.id === id))
if (unknown.length) throw new Error(`No theme named ${unknown.join(', ')}`)

const before = (await readFile(OUT, 'utf8').catch(() => '')) || '{}'
const old: Record<string, Glow> = JSON.parse(before)
const glows: Record<string, Glow & { name: string }> = {}
for (const { id, name } of themes) glows[id] = { name, ...(old[id] ?? { ground: '', image: '' }) }
await writeFile(OUT, before)
const game = await serveGame()
await inPages(
    asked.length ? themes.filter(({ id }) => asked.includes(id)) : themes,
    async ({ id }) => {
        Object.assign(glows[id], await bakeGlow(id))
    },
)
await game.close()
await writeFile(OUT, `${JSON.stringify(glows, null, 4)}\n`)

async function bakeGlow(theme: string): Promise<Glow> {
    const choice = { theme, map: 'crucible', scene: 'combat', query: 'hud=0' }
    const page = await openScene(game, choice, VIEW)
    const shots: string[] = []
    for (let i = 0; i < SHOTS; i++) {
        await page.evaluate((frames: number) => window.__bench!.skip(frames), SHOT_GAP_FRAMES)
        shots.push((await page.screenshot()).toString('base64'))
    }
    const glow = await page.evaluate(blurFrames, shots)
    console.log(`${theme}: ${glow.image.length} characters`)
    await page.close()
    return glow
}

async function blurFrames(frames: string[]): Promise<Glow> {
    const [width, height] = [48, 27]
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    const pixels: Uint8ClampedArray[] = []
    for (const frame of frames) {
        const image = new Image()
        image.src = `data:image/png;base64,${frame}`
        await image.decode()
        const small = await createImageBitmap(image, {
            resizeWidth: width,
            resizeHeight: height,
            resizeQuality: 'high',
        })
        ctx.drawImage(small, 0, 0)
        pixels.push(ctx.getImageData(0, 0, width, height).data)
    }
    const middle = ctx.createImageData(width, height)
    middle.data.set(
        middle.data.map(
            (_, i) => pixels.map((p) => p[i]).sort((a, b) => a - b)[pixels.length >> 1],
        ),
    )
    ctx.putImageData(middle, 0, 0)
    const [r, g, b] = ctx.getImageData(0, height >> 1, 1, 1).data
    const sharp = await createImageBitmap(canvas)
    ctx.filter = 'blur(1.6px)'
    for (const spread of [6, 0]) {
        ctx.drawImage(sharp, -spread, -spread, width + spread * 2, height + spread * 2)
    }
    const ground = `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
    return { ground, image: canvas.toDataURL('image/webp', 0.8) }
}
