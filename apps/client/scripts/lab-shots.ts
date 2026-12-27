import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, installedBrowser } from './browser'

const BASE = process.env.LAB_URL ?? 'http://localhost:8080/lab.html'
const OUT = process.env.LAB_OUT ?? 'lab-shots'
const THEMES = (process.env.LAB_THEMES ?? 'foundry,wizard').split(',')
const MAPS = (process.env.LAB_MAPS ?? 'crucible,spire').split(',')

const browser = await chromium.launch({ ...installedBrowser(), args: ['--ignore-gpu-blocklist'] })
const page = await browser.newPage({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: 1,
})

for (const theme of THEMES) {
    for (const map of MAPS) {
        const dir = join(OUT, theme, map)
        await mkdir(dir, { recursive: true })
        await page.goto(`${BASE}?theme=${theme}&map=${map}&zoom=2`)
        await page.waitForSelector('body[data-ready="true"]', { timeout: 20000 })
        for (const section of await page.$$('section[data-shot]')) {
            const name = await section.getAttribute('data-shot')
            await section.screenshot({ path: join(dir, `${name}.png`) })
        }
        console.log(`wrote ${dir}`)
    }
}

await browser.close()
