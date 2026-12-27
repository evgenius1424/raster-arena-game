import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { listThemes } from '../src/themes'
import type { measureTheme } from '../src/bench/readability'
import { isReadable, TARGET, type Readability } from '../src/themes/readability'
import { inPages, serveGame } from './scenes'

const SEED = 1
const MAPS = 'public/maps'
const BLANK = 'readability.html'

const { values: options } = parseArgs({
    options: {
        themes: { type: 'string', default: 'all' },
        maps: { type: 'string', default: 'all' },
        out: { type: 'string', default: '' },
    },
})

const themes =
    options.themes === 'all' ? listThemes().map(({ id }) => id) : options.themes.split(',')
const maps = options.maps === 'all' ? await mapNames() : options.maps.split(',')
const results: Record<string, Readability[]> = {}

if (options.out) await mkdir(options.out, { recursive: true })
const game = await serveGame()
await inPages(themes, async (theme) => {
    const page = await game.browser.newPage()
    await page.route(`**/${BLANK}`, (route: { fulfill(response: object): Promise<void> }) =>
        route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
    )
    await page.goto(game.base + BLANK)
    results[theme] = []
    for (const map of maps) {
        const text = await readFile(join(MAPS, `${map}.txt`), 'utf8')
        const { result, squint }: ReturnType<typeof measureTheme> = await page.evaluate(
            `import('/src/bench/readability.ts').then((m) => m.measureTheme(${JSON.stringify(theme)}, ${JSON.stringify(text)}, ${SEED}))`,
        )
        results[theme].push(result)
        if (options.out)
            await writeFile(
                join(options.out, `${theme}-${map}-squint.png`),
                Buffer.from(squint.split(',')[1]!, 'base64'),
            )
    }
    await page.close()
})
await game.close()

console.log(
    `Target: step ${TARGET.minStep} to ${TARGET.maxStep}, weak edges up to ${TARGET.maxWeak}%, misread tiles up to ${TARGET.maxMisread}%\n`,
)
console.table(Object.fromEntries(themes.map((theme) => [theme, summary(results[theme]!)])))

function summary(list: Readability[]) {
    const steps = list.map(({ step }) => step)
    return {
        'step min': round(Math.min(...steps)),
        'step mean': round(steps.reduce((sum, step) => sum + step, 0) / steps.length),
        'weak % worst': round(Math.max(...list.map(({ weak }) => weak))),
        'misread % worst': round(Math.max(...list.map(({ misread }) => misread))),
        'maps readable': `${list.filter(isReadable).length} of ${list.length}`,
    }
}

async function mapNames() {
    const files = await readdir(MAPS)
    return files.filter((name) => name.endsWith('.txt')).map((name) => name.slice(0, -4))
}

function round(value: number) {
    return Math.round(value * 10) / 10
}
