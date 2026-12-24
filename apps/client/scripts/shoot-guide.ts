import { mkdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { listThemes } from '../src/themes'

const OUT = fileURLToPath(new URL('../public/themes', import.meta.url))
const VIEW = { width: 960, height: 720 }
const WARM_UP_MS = 9000
const PAGES_AT_ONCE = 3
const MAP = 'crucible'

const { chromium } = createRequire(import.meta.url)('playwright')
const wanted = process.argv.slice(2)
const themes = listThemes().filter(({ id }) => !wanted.length || wanted.includes(id))

await mkdir(OUT, { recursive: true })
const server = await createServer({ server: { port: 0 } })
await server.listen()
const base = server.resolvedUrls!.local[0]!
const browser = await chromium.launch()

const queue = themes.map(({ id }) => id)
await Promise.all(Array.from({ length: PAGES_AT_ONCE }, shootQueue))

await browser.close()
await server.close()

async function shootQueue() {
    for (let id = queue.shift(); id; id = queue.shift()) await shoot(id)
}

async function shoot(theme: string) {
    const page = await browser.newPage({ viewport: VIEW })
    await page.goto(`${base}?theme=${theme}&mapfile=${MAP}&bots=5`)
    await page.waitForSelector('#loader', { state: 'detached' })
    await page.addStyleTag({ content: '.ra-overlay{display:none!important}' })
    await page.waitForTimeout(WARM_UP_MS)
    await page.screenshot({ path: `${OUT}/${theme}.jpg`, type: 'jpeg', quality: 80 })
    console.log(theme)
    await page.close()
}
