import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const OUT = new URL('../src/loader/glows.json', import.meta.url)
const VIEW = { width: 1280, height: 720 }
const FRAMES = 5
const FRAME_GAP_MS = 900

interface Glow {
    ground: string
    image: string
}

const { chromium } = createRequire(import.meta.url)('playwright')
await writeFile(OUT, (await readFile(OUT, 'utf8').catch(() => '')) || '{}')
const server = await createServer({ server: { port: 0 } })
await server.listen()
const base = server.resolvedUrls!.local[0]
const browser = await chromium.launch()

const glows: Record<string, Glow & { name: string }> = {}
for (const { id, name } of await themes()) glows[id] = { name, ...(await bakeGlow(id)) }
await writeFile(OUT, `${JSON.stringify(glows, null, 4)}\n`)

await browser.close()
await server.close()

async function themes(): Promise<{ id: string; name: string }[]> {
    const page = await browser.newPage()
    await page.goto(base)
    const list = await page.evaluate(async () => {
        const index: string = '/src/themes/index.ts'
        const { listThemes }: typeof import('../src/themes') = await import(index)
        return listThemes().map(({ id, name }) => ({ id, name }))
    })
    await page.close()
    return list
}

async function bakeGlow(theme: string): Promise<Glow> {
    const page = await browser.newPage({ viewport: VIEW })
    await page.goto(`${base}?theme=${theme}&mapfile=crucible`)
    await page.waitForSelector('.title')
    await page.waitForSelector('#loader', { state: 'detached' })
    await page.addStyleTag({ content: '.ra-overlay{display:none!important}' })
    const frames: string[] = []
    for (let i = 0; i < FRAMES; i++) {
        await page.waitForTimeout(FRAME_GAP_MS)
        frames.push((await page.screenshot()).toString('base64'))
    }
    const glow = await page.evaluate(blurFrames, frames)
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
