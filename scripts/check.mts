import { execFileSync, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const MAIN = 'origin/main'
const ROOT = join(import.meta.dirname, '..')
const RUST_FILES = [
    'Cargo.toml',
    'Cargo.lock',
    'crates',
    'apps/server',
    'packages/game-wasm',
    'apps/client/public/maps',
]

interface Part {
    name: string
    command: string
    skipped?: boolean
}

const everything = process.argv.includes('--all')
const parts: Part[] = [
    { name: 'oxlint', command: 'npx oxlint' },
    { name: 'prettier', command: 'npx prettier --check --cache .' },
    { name: 'types', command: 'npm run typecheck --workspaces --if-present' },
    { name: 'js tests', command: 'npm test --workspaces --if-present' },
    {
        name: 'rust',
        command: 'cargo fmt --all --check && cargo test --workspace',
        skipped: !everything && isSameAsMain(RUST_FILES),
    },
]

process.chdir(ROOT)
if (!existsSync('node_modules')) execFileSync('npm', ['ci'], { stdio: 'inherit' })
const passed = await Promise.all(parts.map(check))
process.exit(passed.every(Boolean) ? 0 : 1)

async function check({ name, command, skipped }: Part) {
    if (skipped) {
        console.log(`- ${name}: skipped, its files are the same as on ${MAIN} (--all runs it)`)
        return true
    }
    const started = performance.now()
    const { code, output } = await run(command)
    const seconds = ((performance.now() - started) / 1000).toFixed(1)
    if (code) console.log(`${output}\n✗ ${name}: failed after ${seconds} s (${command})`)
    else console.log(`✓ ${name}: ${seconds} s`)
    return code === 0
}

function run(command: string) {
    return new Promise<{ code: number | null; output: string }>((resolve) => {
        const child = spawn(command, { shell: true })
        let output = ''
        child.stdout.on('data', (data) => (output += data))
        child.stderr.on('data', (data) => (output += data))
        child.on('close', (code) => resolve({ code, output }))
    })
}

function isSameAsMain(files: string[]) {
    try {
        const base = git('merge-base', 'HEAD', MAIN).trim()
        const changed = git('diff', '--name-only', base, '--', ...files)
        const added = git('ls-files', '--others', '--exclude-standard', '--', ...files)
        return !changed && !added
    } catch {
        return false
    }
}

function git(...args: string[]) {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' })
}
