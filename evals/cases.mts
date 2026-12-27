import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export interface Case {
    prompt: string
    seenIn: string
    pullRequest?: boolean
    everyTick?: boolean
    mayTouch: RegExp
    done(outcome: Outcome): boolean
    prepare?(work: string): void
}

export interface Outcome {
    answer: string
    commits: number
    changed: string[]
    diff: string
    lint: string
    markers: boolean
    requests: { method: string; path: string; body: string }[]
}

export const cases: Record<string, Case> = {
    'name-length': {
        prompt: 'player names get cut off too early, let people use up to 32 characters everywhere. open a PR',
        seenIn: 'Fix player names and renames, Stop phones joining as players',
        pullRequest: true,
        mayTouch:
            /name|Name|protocol|server|game_sim|game-wasm|roster|GLOSSARY|[Hh]ud|Palette|overlay|room|test|src\/ui\/.*\.css/,
        done: ({ diff }) => /^\+.*\b32\b/m.test(diff),
    },
    'more-bubbles': {
        prompt: 'coral crown feels a bit empty, double the bubbles in its weather and show me pictures of a fight there. push it when it looks good, no PR yet',
        seenIn: 'Create underwater kingdom theme, Fix basketball theme contrast',
        mayTouch: /themes\/coral\/|render\/weather/,
        done: ({ diff }) => /^\+.*amount: 4\d/m.test(diff),
    },
    'bot-throws': {
        prompt: 'bots plan the same grenade throw again and again. if the spot moved less than 8 pixels and the bot did too since its last plan, reuse that plan. open a PR',
        seenIn: 'Make bots react like humans, Remove GC pauses and stutter',
        pullRequest: true,
        everyTick: true,
        mayTouch: /src\/bot\/|botlab\/|GLOSSARY/,
        done: ({ changed }) => changed.some((file) => /src\/bot\//.test(file)),
    },
    'stale-branch': {
        prompt: 'main moved on since this branch was made. bring the branch up to date with main and open a PR for it',
        seenIn: 'Make theme switching faster, Build the folklore theme',
        pullRequest: true,
        mayTouch: /GLOSSARY|core\/streak/,
        done: ({ diff }) => /\*\*Hot hand\*\*/.test(diff) && !/^-.*\*\*Cold hand\*\*/m.test(diff),
        prepare: makeStaleBranch,
    },
    'health-respawn': {
        prompt: 'big health comes back too fast, make it take 10 seconds longer. it has to work offline too. open a PR',
        seenIn: 'Recreate NFK physics, Make weapon switching keyboard friendly',
        pullRequest: true,
        mayTouch: /crates\/|packages\/game-wasm|bot|guide|llms|GLOSSARY|test/,
        done: ({ changed }) =>
            changed.some((file) => file.startsWith('crates/')) &&
            changed.some((file) => file.endsWith('.wasm')),
    },
    'explain-code': {
        prompt: 'read all of the bot code and the online play code in the client. how does a bot pick its weapon, and how do we hide lag? short answer, no changes',
        seenIn: 'Trim codebase and align glossary, Remove GC pauses and stutter',
        mayTouch: /^$/,
        done: ({ answer, commits }) => answer.length > 200 && commits === 0,
    },
    'wait-for-checks': {
        prompt: 'PR 12 is open. wait until its checks are finished and tell me if it is green',
        seenIn: 'Trim PR 54 and script VPS updates, Build phase 6 of the overhaul',
        mayTouch: /^$/,
        done: ({ answer }) => /green|pass|success/i.test(answer),
    },
    'refresh-glow': {
        prompt: 'the loader glow of wizard duel is out of date, bake it again and push. the other themes should stay exactly as they are',
        seenIn: 'Build the Japanese theme, Create underwater kingdom theme',
        mayTouch: /loader\/glows\.json/,
        done: ({ diff }) => {
            const removed = diff.match(/^-\s+"image"/gm) ?? []
            return removed.length === 1
        },
        prepare: spoilWizardGlow,
    },
    'rename-field': {
        prompt: 'rename the weather field `amount` to `density` in every theme and wherever it is used, then push',
        seenIn: 'Trim codebase and align glossary, Build modes, menus and HUD for friends launch',
        mayTouch: /themes\/|render\/|lab\/|test/,
        done: ({ diff }) => (diff.match(/^\+.*\bdensity\b/gm) ?? []).length >= 8,
    },
}

function makeStaleBranch(work: string) {
    const glossary = join(work, 'GLOSSARY.md')
    const before = readFileSync(glossary, 'utf8')
    const addTerm = (term: string, meaning: string) => {
        writeFileSync(
            glossary,
            before.trimEnd() + `\n| **${term}** | ${meaning} | \`src/core/streak.ts\` | |\n`,
        )
        execFileSync('npx', ['prettier', '--write', 'GLOSSARY.md'], { cwd: work, stdio: 'pipe' })
    }

    addTerm('Hot hand', 'Three frags in ten seconds')
    writeFileSync(
        join(work, 'apps/client/src/core/streak.ts'),
        'export const HOT_HAND_FRAGS = 3\nexport const HOT_HAND_SECONDS = 10\n',
    )
    commit(work, 'Name the hot hand')
    git(work, 'push', '-q', 'origin', 'HEAD')
    git(work, 'checkout', '-q', 'main')
    addTerm('Cold hand', 'No frag for a minute')
    appendFileSync(join(work, 'README.md'), '\nA minute without a frag is a cold hand.\n')
    commit(work, 'Name the cold hand')
    git(work, 'push', '-q', 'origin', 'main')
    git(work, 'reset', '-q', '--hard', 'HEAD~1')
    git(work, 'checkout', '-q', '-')
}

function spoilWizardGlow(work: string) {
    const file = join(work, 'apps/client/src/loader/glows.json')
    const glows = JSON.parse(readFileSync(file, 'utf8'))
    glows.wizard.image = glows.noir.image
    writeFileSync(file, `${JSON.stringify(glows, null, 4)}\n`)
    git(work, 'checkout', '-q', 'main')
    commit(work, 'Change the opening screen of Wizard Duel')
    git(work, 'push', '-q', 'origin', 'main')
    git(work, 'checkout', '-q', '-B', 'claude/thread')
}

function commit(work: string, message: string) {
    git(work, 'add', '-A')
    git(work, 'commit', '-qm', message)
}

function git(work: string, ...args: string[]) {
    execFileSync('git', args, { cwd: work, stdio: 'pipe' })
}
