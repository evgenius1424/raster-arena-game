import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const ROOT = join(import.meta.dirname, '..')

process.chdir(ROOT)
const message = process.argv.slice(2).join('\n\n') || readFileSync(0, 'utf8')
const branch = git('branch', '--show-current')
if (!message.trim()) stop('Say what changed: npm run ship -- "Message"')
if (!branch || branch === 'main') stop('Switch to a branch first')

const files = changedFiles()
const conflicts = files.filter((file) => /^(<{7}|>{7}) /m.test(readFileSync(file, 'utf8')))
if (conflicts.length) stop(`Conflict markers in ${conflicts.join(', ')}`)
if (files.length)
    run('npx', 'prettier', '--write', '--ignore-unknown', '--log-level', 'warn', ...files)
run('npm', 'run', '--silent', 'check')
git('add', '--all')
if (git('status', '--porcelain')) run('git', 'commit', '--quiet', '--message', message.trim())
run('git', 'push', '--quiet', '--set-upstream', 'origin', branch)
console.log(
    `Pushed ${git('log', '--oneline', '-1')}\n${git('show', '--stat', '--format=', 'HEAD')}`,
)

function changedFiles() {
    const changed = git('diff', '--name-only', 'HEAD').split('\n')
    const added = git('ls-files', '--others', '--exclude-standard').split('\n')
    return [...changed, ...added].filter((file) => file && existsSync(file))
}

function run(command: string, ...args: string[]) {
    const { status } = spawnSync(command, args, { stdio: 'inherit' })
    if (status) stop(`Nothing was pushed: ${command} ${args.slice(0, 3).join(' ')} failed`)
}

function git(...args: string[]) {
    return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function stop(reason: string): never {
    console.error(reason)
    process.exit(1)
}
