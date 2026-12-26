import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { listThemes } from '../src/themes'
import { inPages, openScene, serveGame } from './scenes'

const OUT = fileURLToPath(new URL('../public/themes', import.meta.url))
const VIEW = { viewport: { width: 960, height: 720 } }
const WARM_UP_FRAMES = 540
const MAP = 'crucible'

const wanted = process.argv.slice(2)
const themes = listThemes().filter(({ id }) => !wanted.length || wanted.includes(id))

await mkdir(OUT, { recursive: true })
const game = await serveGame()
await inPages(themes, async ({ id: theme }) => {
    const page = await openScene(game, { theme, map: MAP, scene: 'combat' }, VIEW)
    await page.evaluate((frames: number) => window.__bench!.skip(frames), WARM_UP_FRAMES)
    await page.screenshot({ path: `${OUT}/${theme}.jpg`, type: 'jpeg', quality: 80 })
    console.log(theme)
    await page.close()
})
await game.close()
