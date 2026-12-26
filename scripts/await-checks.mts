import { execFileSync } from 'node:child_process'
import { setTimeout as wait } from 'node:timers/promises'

const REPO = 'repos/evgenius1424/raster-arena-game'
const POLL_MS = 5_000
const GIVE_UP_MS = 9 * 60_000

const target =
    process.argv[2] ?? execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
const sha = /^\d{1,6}$/.test(target) ? get(`${REPO}/pulls/${target}`).head.sha : target
const started = Date.now()

for (;;) {
    const results = readResults()
    const waiting = results.filter(({ state }) => state === 'pending')
    if (results.length && !waiting.length) finish(results)
    if (Date.now() - started > GIVE_UP_MS) {
        console.log(
            `Still waiting for ${waiting.map(({ name }) => name).join(', ') || 'a first check'}`,
        )
        process.exit(2)
    }
    await wait(POLL_MS)
}

function readResults() {
    const { statuses } = get(`${REPO}/commits/${sha}/status`)
    const { check_runs } = get(`${REPO}/commits/${sha}/check-runs`)
    return [
        ...statuses.map(({ context, state }: Record<string, string>) => ({ name: context, state })),
        ...check_runs.map(({ name, status, conclusion }: Record<string, string>) => ({
            name,
            state: status === 'completed' ? conclusion : 'pending',
        })),
    ] as { name: string; state: string }[]
}

function finish(results: { name: string; state: string }[]): never {
    for (const { name, state } of results) console.log(`${name}: ${state}`)
    process.exit(results.every(({ state }) => /success|neutral|skipped/.test(state)) ? 0 : 1)
}

function get(path: string) {
    return JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8' }))
}
