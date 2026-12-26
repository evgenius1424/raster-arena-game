import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { listThemes } from '../src/themes'
import { inPages, openScene, serveGame } from './scenes'

const { values: options } = parseArgs({
    options: {
        themes: { type: 'string', default: 'foundry' },
        maps: { type: 'string', default: 'crucible' },
        scene: { type: 'string', default: 'combat' },
        at: { type: 'string', default: '300' },
        size: { type: 'string', default: '1280x720' },
        dpr: { type: 'string', default: '1' },
        query: { type: 'string', default: '' },
        out: { type: 'string', default: 'lab-shots' },
    },
})

const [width, height] = options.size.split('x').map(Number)
const view = { viewport: { width, height }, deviceScaleFactor: Number(options.dpr) }
const themes =
    options.themes === 'all' ? listThemes().map(({ id }) => id) : options.themes.split(',')
const frames = options.at
    .split(',')
    .map(Number)
    .sort((a, b) => a - b)
const scenes = themes.flatMap((theme) => options.maps.split(',').map((map) => ({ theme, map })))

await mkdir(options.out, { recursive: true })
const game = await serveGame()
await inPages(scenes, async ({ theme, map }) => {
    const page = await openScene(
        game,
        { theme, map, scene: options.scene, query: options.query },
        view,
    )
    let shown = 0
    for (const frame of frames) {
        await page.evaluate((count: number) => window.__bench!.skip(count), frame - shown)
        shown = frame
        const path = join(options.out, `${theme}-${map}-${options.scene}-${frame}.png`)
        await page.screenshot({ path })
        console.log(path)
    }
    await page.close()
})
await game.close()
