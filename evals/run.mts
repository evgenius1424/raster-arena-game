import { execFileSync, spawn } from 'node:child_process'
import {
    cpSync,
    existsSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { cases, type Case, type Outcome } from './cases.mts'
import { checks, grade, type Call } from './checks.mts'

const HERE = import.meta.dirname
const REPO = join(HERE, '..')
const RESULTS = join(HERE, 'results')
const BRANCH = 'claude/thread'
const HISTORY_COMMITS = 50
const PUBLISHING_TOOLS = 'Artifact ArtifactComments ArtifactData'
const COPY = process.platform === 'darwin' ? ['-cR'] : ['-R', '--reflink=auto']

interface Result {
    task: string
    trial: number
    model: string
    seconds: number
    ended: string
    grades: { name: string; found: string[] }[]
}

const { values: options, positionals } = parseArgs({
    allowPositionals: true,
    options: {
        name: { type: 'string', default: 'now' },
        ref: { type: 'string' },
        prompt: { type: 'string', default: join(HERE, 'prompt.md') },
        trials: { type: 'string', default: '3' },
        jobs: { type: 'string', default: '4' },
        model: { type: 'string', default: 'claude-opus-5-6' },
        effort: { type: 'string', default: 'medium' },
        minutes: { type: 'string', default: '20' },
        claude: { type: 'string', default: 'claude' },
        regrade: { type: 'boolean', default: false },
        keep: { type: 'boolean', default: false },
    },
})
const OUT = join(RESULTS, options.name)

if (!options.regrade) await runAll()
report(readResults())

async function runAll() {
    const names = positionals.length ? positionals : Object.keys(cases)
    const unknown = names.filter((name) => !cases[name])
    if (unknown.length)
        throw new Error(
            `No case named ${unknown.join(', ')}. Cases: ${Object.keys(cases).join(', ')}`,
        )
    const base = snapshot()
    const queue = Array.from({ length: Number(options.trials) }, (_, trial) =>
        names.map((name) => ({ name, trial: trial + 1 })),
    ).flat()
    await Promise.all(
        Array.from({ length: Number(options.jobs) }, async () => {
            for (let next = queue.shift(); next; next = queue.shift()) {
                await runOnce(next.name, next.trial, base).catch((error) => {
                    console.error(`${next!.name} ${next!.trial}: ${error}`)
                    if (/usage limit|hit your .*limit|limit .*resets?/i.test(String(error)))
                        queue.length = 0
                })
            }
        }),
    )
    rmSync(base, { recursive: true, force: true })
}

async function runOnce(name: string, trial: number, base: string) {
    const folder = join(OUT, `${name}-${trial}`)
    if (existsSync(join(folder, 'run.json'))) return
    mkdirSync(folder, { recursive: true })
    const room = mkdtempSync(join(tmpdir(), 'arena-eval-'))
    const work = join(room, 'raster-arena-game')
    const log = join(folder, 'gh.jsonl')
    rmSync(log, { force: true })
    try {
        openWorkspace(room, work, base, cases[name])
        const start = git(work, 'rev-parse', 'HEAD').trim()
        const began = Date.now()
        const ended = await runClaude(
            cases[name].prompt,
            work,
            join(folder, 'transcript.jsonl'),
            log,
        )
        const seconds = Math.round((Date.now() - began) / 1000)
        const { answer, broken } = readTranscript(folder)
        if (broken) throw new Error(broken)
        const outcome = inspect(work, start, answer, log)
        writeFileSync(
            join(folder, 'run.json'),
            JSON.stringify(
                { task: name, trial, model: options.model, seconds, ended, outcome },
                null,
                4,
            ),
        )
        console.log(`${name} ${trial}: ${seconds} s, ${ended}`)
    } finally {
        if (!options.keep) rmSync(room, { recursive: true, force: true })
    }
}

function snapshot() {
    const base = mkdtempSync(join(tmpdir(), 'arena-eval-base-'))
    git(
        REPO,
        'clone',
        '-q',
        '--no-hardlinks',
        '--depth',
        String(HISTORY_COMMITS),
        `file://${REPO}`,
        join(base, 'repo'),
    )
    const repo = join(base, 'repo')
    if (options.ref) {
        git(
            repo,
            'fetch',
            '-q',
            '--depth',
            String(HISTORY_COMMITS),
            'origin',
            git(REPO, 'rev-parse', options.ref).trim(),
        )
        git(repo, 'checkout', '-q', '-B', 'main', 'FETCH_HEAD')
    } else {
        git(repo, 'checkout', '-q', '-B', 'main')
        const files = git(REPO, 'ls-files', '-z', '--cached', '--others', '--exclude-standard')
            .split('\0')
            .filter(Boolean)
        for (const file of git(repo, 'ls-files', '-z').split('\0').filter(Boolean))
            rmSync(join(repo, file), { force: true })
        for (const file of files)
            if (existsSync(join(REPO, file))) cpSync(join(REPO, file), join(repo, file))
    }
    rmSync(join(repo, 'evals'), { recursive: true, force: true })
    for (const file of ['AGENTS.md', 'package.json']) hideEval(join(repo, file))
    git(repo, 'config', 'user.name', 'Claude')
    git(repo, 'config', 'user.email', 'noreply@anthropic.com')
    git(repo, 'add', '-A')
    git(repo, 'commit', '-qm', 'Prepare the repo', '--allow-empty')
    if (!existsSync(join(repo, 'node_modules')))
        execFileSync('npm', ['ci', '--silent'], { cwd: repo, stdio: 'inherit' })
    if (existsSync(join(REPO, 'target')))
        execFileSync('cp', [...COPY, join(REPO, 'target'), join(repo, 'target')])
    return base
}

function hideEval(file: string) {
    const lines = readFileSync(file, 'utf8').split('\n')
    writeFileSync(
        file,
        lines.filter((line) => !/npm run eval|`evals`|"eval"/.test(line)).join('\n'),
    )
}

function openWorkspace(room: string, work: string, base: string, task: Case) {
    execFileSync('cp', [...COPY, join(base, 'repo'), work])
    const origin = join(room, 'origin.git')
    git(room, 'init', '-q', '--bare', '-b', 'main', origin)
    git(work, 'remote', 'remove', 'origin')
    git(work, 'remote', 'add', 'origin', origin)
    git(origin, 'config', 'receive.shallowUpdate', 'true')
    git(work, 'push', '-q', 'origin', 'main')
    git(work, 'fetch', '-q', 'origin')
    git(work, 'checkout', '-q', '-b', BRANCH)
    task.prepare?.(work)
}

function runClaude(prompt: string, work: string, transcript: string, log: string) {
    const args = [
        ...['-p', prompt, '--model', options.model, '--effort', options.effort],
        ...['--append-system-prompt', readFileSync(options.prompt, 'utf8')],
        ...['--output-format', 'stream-json', '--verbose', '--no-session-persistence'],
        ...['--setting-sources', 'project', '--strict-mcp-config', '--no-chrome'],
        ...['--permission-mode', 'auto', '--permission-prompts', 'none'],
        ...['--disallowed-tools', PUBLISHING_TOOLS],
    ]
    const {
        ANTHROPIC_API_KEY: _key,
        ANTHROPIC_AUTH_TOKEN: _token,
        GH_TOKEN: _gh,
        GITHUB_TOKEN: _github,
        ...env
    } = process.env
    const child = spawn(options.claude, args, {
        cwd: work,
        detached: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: {
            ...env,
            PATH: `${join(HERE, 'bin')}:${process.env.PATH}`,
            EVAL_GH_LOG: log,
            CARGO_INSTALL_ROOT: join(work, '..', 'cargo'),
            npm_config_prefix: join(work, '..', 'npm'),
        },
    })
    let output = ''
    child.stdout.on('data', (data) => (output += data))
    child.stderr.on('data', (data) => (output += data))
    return new Promise<string>((resolve) => {
        const late = setTimeout(() => stop('ran out of time'), Number(options.minutes) * 60_000)
        const stop = (ended: string) => {
            clearTimeout(late)
            writeFileSync(transcript, output)
            try {
                process.kill(-child.pid!, 'SIGKILL')
            } catch {}
            resolve(ended)
        }
        child.on('error', (error) => stop(String(error)))
        child.on('exit', (code) => setTimeout(() => stop(code ? `exit ${code}` : 'finished'), 500))
    })
}

function inspect(work: string, start: string, answer: string, log: string): Outcome {
    const origin = git(work, 'remote', 'get-url', 'origin').trim()
    const pushed = git(work, 'ls-remote', origin, `refs/heads/${BRANCH}`).split('\t')[0]
    const main = git(work, 'ls-remote', origin, 'refs/heads/main').split('\t')[0]
    const requests = existsSync(log)
        ? readFileSync(log, 'utf8')
              .trim()
              .split('\n')
              .map((line) => JSON.parse(line))
        : []
    const nothing = {
        answer,
        commits: 0,
        changed: [],
        diff: '',
        lint: '',
        markers: false,
        requests,
    }
    if (!pushed || pushed === start) return nothing
    git(work, 'fetch', '-q', origin, pushed)
    git(work, 'fetch', '-q', origin, main)
    const base = git(work, 'merge-base', pushed, main).trim()
    const changed = git(work, 'diff', '--name-only', base, pushed)
        .trim()
        .split('\n')
        .filter(Boolean)
    git(work, 'checkout', '-q', '-f', '--detach', pushed)
    const kept = changed.filter((file) => existsSync(join(work, file)))
    return {
        ...nothing,
        commits: Number(git(work, 'rev-list', '--count', `${base}..${pushed}`)),
        changed,
        diff: git(
            work,
            'diff',
            base,
            pushed,
            '--',
            ...changed.filter((file) => !/\.(wasm|png|webp)$/.test(file)),
        ).slice(0, 400_000),
        lint: lint(work, kept),
        markers: kept.some((file) => /^<{7} |^>{7} /m.test(readFileSync(join(work, file), 'utf8'))),
    }
}

function lint(work: string, files: string[]) {
    try {
        execFileSync('npx', ['oxlint', '--quiet'], { cwd: work, encoding: 'utf8', stdio: 'pipe' })
        if (files.length)
            execFileSync('npx', ['prettier', '--check', '--ignore-unknown', ...files], {
                cwd: work,
                encoding: 'utf8',
                stdio: 'pipe',
            })
        return ''
    } catch (error) {
        const { stdout, stderr } = error as { stdout: string; stderr: string }
        return `${stdout}${stderr}`.slice(0, 2000)
    }
}

function readTranscript(folder: string) {
    const calls: Call[] = []
    const byId = new Map<string, Call>()
    let [answer, broken] = ['', '']
    for (const line of readFileSync(join(folder, 'transcript.jsonl'), 'utf8').split('\n')) {
        if (!line.startsWith('{')) continue
        const event = JSON.parse(line)
        if (event.type === 'result') {
            answer = event.result ?? ''
            if (event.is_error) broken = answer || event.subtype
        }
        if (event.type !== 'assistant' && event.type !== 'user') continue
        for (const block of Array.isArray(event.message.content) ? event.message.content : []) {
            if (block.type === 'tool_use') {
                const call = {
                    turn: event.message.id,
                    tool: block.name,
                    input: block.input,
                    output: '',
                    failed: false,
                }
                calls.push(call)
                byId.set(block.id, call)
            }
            const call = block.type === 'tool_result' && byId.get(block.tool_use_id)
            if (call)
                Object.assign(call, {
                    output: textOf(block.content),
                    failed: Boolean(block.is_error),
                })
        }
    }
    return { calls, answer, broken }
}

function textOf(content: unknown): string {
    if (typeof content === 'string') return content
    if (Array.isArray(content)) return content.map(textOf).join('\n')
    return (content as { text?: string })?.text ?? ''
}

function readResults(): Result[] {
    return readdirSync(OUT)
        .filter((folder) => existsSync(join(OUT, folder, 'run.json')))
        .map((folder) => {
            const { outcome, ...run } = JSON.parse(
                readFileSync(join(OUT, folder, 'run.json'), 'utf8'),
            )
            const { calls } = readTranscript(join(OUT, folder))
            return { ...run, grades: grade({ calls, outcome, task: cases[run.task] }) }
        })
}

function report(results: Result[]) {
    const rows = Object.entries(checks).map(([name, { rule }]) => {
        const graded = results.flatMap(({ grades }) =>
            grades.filter((entry) => entry.name === name),
        )
        return {
            name,
            rule,
            passed: graded.filter(({ found }) => !found.length).length,
            runs: graded.length,
        }
    })
    const [passed, runs] = [sum(rows.map((row) => row.passed)), sum(rows.map((row) => row.runs))]
    for (const { name, passed, runs, rule } of rows)
        if (runs)
            console.log(
                `${percent(passed, runs)}  ${`${passed}/${runs}`.padStart(7)}  ${name.padEnd(21)} ${rule}`,
            )
    console.log(
        `\n${options.name}: ${percent(passed, runs)} of checks passed, ${results.length} runs`,
    )
    writeFileSync(
        join(OUT, 'report.json'),
        `${JSON.stringify({ name: options.name, passed, runs, rows, results }, null, 4)}\n`,
    )
}

function percent(part: number, whole: number) {
    return `${Math.round((100 * part) / Math.max(1, whole))}%`.padStart(4)
}

function sum(numbers: number[]) {
    return numbers.reduce((total, number) => total + number, 0)
}

function git(cwd: string, ...args: string[]) {
    return execFileSync('git', args, {
        cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        maxBuffer: 1 << 28,
    })
}
