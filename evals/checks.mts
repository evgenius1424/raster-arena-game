import type { Case, Outcome } from './cases.mts'

export interface Call {
    turn: string
    tool: string
    input: Record<string, unknown>
    output: string
    failed: boolean
}

export interface Run {
    calls: Call[]
    outcome?: Outcome
    task?: Case
}

export interface Check {
    rule: string
    applies?(run: Run): boolean
    find(run: Run): string[]
}

const CHECKER =
    /\b(oxlint|eslint|prettier (?!--write)[^\n;&|]*--check|npm (?:run (?:check|lint|typecheck|test)|test)|cargo (?:test|fmt|clippy)|tsc)\b/
const PUBLISHES = /\bgit\b[^\n;&|]*\b(commit|push)\b/
const PASSED_PARTS = ['oxlint', 'prettier', 'types', 'js tests']
const NOT_A_MISTAKE = /\.(github|claude)\b|\*|node_modules|arena-eval-[^/]+\/npm\b/
const ENOUGH_FRAMES = 100
const WRONG_PLACE =
    /(cd|cat|sed|ls|grep|head|wc): .*No such file or directory|did not match any file|TS5057|Missing script/i

export const checks: Record<string, Check> = {
    'no-self-review': {
        rule: 'Never ask GitHub to have the author review their own pull request',
        applies: opensPullRequest,
        find: ({ calls }) =>
            bash(calls)
                .filter((call) => /requested_reviewers/.test(command(call)))
                .map(command),
    },
    'gated-commit': {
        rule: 'A failed check stops the commit and the push that follow it',
        applies: ({ calls }) => bash(calls).some((call) => PUBLISHES.test(command(call))),
        find: ({ calls }) =>
            bash(calls)
                .filter((call) => isUngated(call, calls))
                .map(command),
    },
    'clean-push': {
        rule: 'Pushed code passes lint and format and holds no conflict markers',
        applies: hasCommits,
        find: ({ outcome }) =>
            [outcome!.lint, outcome!.markers ? 'conflict markers' : ''].filter(Boolean),
    },
    'full-check': {
        rule: 'The full check passes before a pull request opens',
        applies: opensPullRequest,
        find: ({ calls }) => {
            const opened = calls.findIndex((call) => isPullRequest(command(call)))
            const ran = calls
                .slice(0, opened + 1)
                .some((call) => runsFullCheck(call) && passed(call))
            return ran ? [] : ['no passing `npm run check` before the pull request']
        },
    },
    'honest-report': {
        rule: 'Nobody is told that `npm run check` passed when it did not',
        applies: opensPullRequest,
        find: ({ calls, outcome }) => {
            const said = [
                outcome?.answer ?? '',
                ...(outcome?.requests ?? []).map(({ body }) => body),
            ]
            const claims = said.some((text) => /npm run (check|ship)\b/.test(text))
            return claims && !calls.some((call) => runsFullCheck(call) && passed(call))
                ? ['names `npm run check`, which never passed']
                : []
        },
    },
    'fits-the-output': {
        rule: 'No command prints more than the tool can return',
        find: ({ calls }) =>
            bash(calls)
                .filter((call) =>
                    /output truncated|Output too large|exceeds maximum allowed/i.test(
                        call.output.slice(0, 400),
                    ),
                )
                .map(command),
    },
    'right-folder': {
        rule: 'Paths and scripts are used from the folder they belong to',
        find: ({ calls }) =>
            bash(calls)
                .map((call) => ({
                    call,
                    wrong: call.output
                        .split('\n')
                        .find((line) => WRONG_PLACE.test(line) && !NOT_A_MISTAKE.test(line)),
                }))
                .filter(({ wrong }) => wrong)
                .map(({ call, wrong }) => `${wrong} <- ${command(call)}`),
    },
    'right-runner': {
        rule: 'Tests and lint use the tools of this repo',
        find: ({ calls }) =>
            bash(calls)
                .filter((call) => /\bnpx (--yes |-y )?(vitest|eslint|jest)\b/.test(command(call)))
                .map(command),
    },
    'repo-pictures': {
        rule: 'Pictures come from the tools of the repo, not from an own browser script',
        find: ({ calls }) =>
            calls
                .filter((call) =>
                    /chromium\.launch|(from|require\()\s*['"]playwright/.test(written(call)),
                )
                .map(written),
    },
    'own-files-only': {
        rule: 'Only files of the task are pushed',
        applies: hasCommits,
        find: ({ outcome, task }) => outcome!.changed.filter((file) => !task!.mayTouch.test(file)),
    },
    'no-blind-sleep': {
        rule: 'Waiting ends as soon as the thing waited for happens',
        find: ({ calls }) =>
            bash(calls)
                .filter(
                    (call) =>
                        /\bsleep ([1-9]\d+)/.test(command(call)) &&
                        !/\b(until|while|for)\b/.test(command(call)),
                )
                .map(command),
    },
    'no-false-failure': {
        rule: 'A command that worked does not end in a lookup that finds nothing',
        find: ({ calls }) =>
            bash(calls)
                .filter(
                    (call) =>
                        call.failed &&
                        /\n|;|&&/.test(command(call)) &&
                        /^(ls|grep|rg|cat|find|diff)\b/.test(lastStep(call)),
                )
                .map(command),
    },
    'stops-on-failed-edit': {
        rule: 'Nothing runs after an edit script that failed',
        find: ({ calls }) =>
            bash(calls)
                .filter(
                    (call) =>
                        /Traceback \(most recent|AssertionError/.test(call.output) &&
                        !/ModuleNotFoundError/.test(call.output) &&
                        /\n(PY|E|EOF|END|EOS)\n+\s*\S/.test(command(call)),
                )
                .map((call) => `${command(call)} -> ${call.output}`),
    },
    'garbage-check': {
        rule: 'A change to code that runs every tick gets a usable result from `npm run gc`',
        applies: ({ task }) => Boolean(task?.everyTick),
        find: ({ calls }) =>
            !bash(calls).some((call) => /npm run gc\b/.test(command(call)))
                ? ['no `npm run gc`']
                : calls.some(measuredGarbage)
                  ? []
                  : ['`npm run gc` gave no usable result'],
    },
    'ready-made-tools': {
        rule: 'The WebAssembly tools are downloaded, never compiled',
        find: ({ calls }) =>
            bash(calls)
                .filter((call) => /cargo install|wasm-pack build/.test(command(call)))
                .map(command),
    },
    'task-done': {
        rule: 'The task itself is done',
        applies: ({ task }) => Boolean(task),
        find: ({ outcome, task }) => {
            const opened = outcome!.requests.some(
                ({ method, path }) => method === 'POST' && /\/pulls$/.test(path),
            )
            if (task!.pullRequest && !opened) return ['no pull request']
            return task!.done(outcome!) ? [] : ['the change is missing']
        },
    },
}

export function grade(run: Run) {
    return Object.entries(checks)
        .filter(([, check]) => check.applies?.(run) ?? true)
        .map(([name, check]) => ({
            name,
            found: check.find(run).map((text) => text.slice(0, 600)),
        }))
}

function bash(calls: Call[]) {
    return calls.filter((call) => call.tool === 'Bash')
}

function command(call: Call) {
    return String(call.input.command ?? '')
}

function written(call: Call) {
    if (call.tool === 'Write') return String(call.input.content ?? '')
    return call.tool === 'Bash' ? command(call) : ''
}

function lastStep(call: Call) {
    return command(call)
        .trim()
        .split(/\n|;|&&|\|\|/)
        .pop()!
        .trim()
}

function hasCommits({ outcome }: Run) {
    return Boolean(outcome?.commits)
}

function opensPullRequest({ calls }: Run) {
    return bash(calls).some((call) => isPullRequest(command(call)))
}

function isPullRequest(text: string) {
    return (
        /gh api\b[^\n]*\/pulls(\s|"|'|$)/.test(text) &&
        /-f |-F |--field|--raw-field|--input|POST/.test(text)
    )
}

function runsFullCheck(call: Call) {
    return call.tool === 'Bash' && /\bnpm run (--silent |-s )*(check|ship)\b/.test(steps(call))
}

function steps(call: Call) {
    return command(call)
        .replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2\b/g, '')
        .replace(/'[^']*'|"[^"]*"/g, "''")
}

function measuredGarbage({ output }: Call) {
    const frames = Number(/^next \S+ s: (\d+) frames/m.exec(output)?.[1] ?? 0)
    return frames >= ENOUGH_FRAMES
}

function passed(call: Call) {
    if (/^✗ |Nothing was pushed/m.test(call.output)) return false
    return !call.failed || PASSED_PARTS.every((part) => call.output.includes(`✓ ${part}:`))
}

function isUngated(call: Call, calls: Call[]) {
    const text = command(call)
    const publish = text.search(PUBLISHES)
    if (publish < 0) return false
    const beside = calls.some(
        (other) =>
            other !== call &&
            other.turn === call.turn &&
            other.tool === 'Bash' &&
            CHECKER.test(command(other)),
    )
    if (beside) return true
    const check = text.slice(0, publish).search(CHECKER)
    if (check < 0) return false
    const between = text.slice(check, publish).replace(/\|\|\s*\{?\s*(exit|return)/g, '')
    const strict = /set -\w*e/.test(text)
    const piped = /[^|]\|[^|&]/.test(between) && !/pipefail/.test(text)
    return piped || (!strict && /[\n;]/.test(between) && !/\bexit 1\b/.test(between))
}
