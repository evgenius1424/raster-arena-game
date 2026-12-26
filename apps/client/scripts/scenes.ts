import { createRequire } from 'node:module'
import { availableParallelism } from 'node:os'
import { createServer } from 'vite'

const SCENE_TIMEOUT_MS = 60000

export type Game = Awaited<ReturnType<typeof serveGame>>

export interface SceneChoice {
    theme: string
    map: string
    scene: string
    query?: string
}

export async function serveGame() {
    const { chromium } = createRequire(import.meta.url)('playwright')
    const server = await createServer({ server: { port: 0 }, logLevel: 'error' })
    await server.listen()
    const browser = await chromium.launch()
    return {
        base: server.resolvedUrls!.local[0]!,
        browser,
        async close() {
            await browser.close()
            await server.close()
        },
    }
}

export async function openScene(game: Game, choice: SceneChoice, view: object) {
    const page = await game.browser.newPage(view)
    page.on('pageerror', (error: Error) => console.error(choice.theme, String(error)))
    const query = new URLSearchParams(choice.query)
    query.set('bench', choice.scene)
    query.set('theme', choice.theme)
    query.set('mapfile', choice.map)
    query.set('view', '1')
    query.set('paused', '1')
    await page.goto(`${game.base}?${query}`)
    await page.waitForFunction(
        () => window.__bench ?? document.body.dataset.bench === 'error',
        undefined,
        { timeout: SCENE_TIMEOUT_MS },
    )
    const result = await page.evaluate(() => window.__benchResult)
    if (result?.error) throw new Error(result.error)
    return page
}

export async function inPages<T>(jobs: T[], work: (job: T) => Promise<void>) {
    const queue = [...jobs]
    const runQueue = async () => {
        for (let job = queue.shift(); job !== undefined; job = queue.shift()) await work(job)
    }
    await Promise.all(Array.from({ length: availableParallelism() }, runQueue))
}
