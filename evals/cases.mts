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
    'spawn-protection': {
        prompt: 'you die right after a respawn too often. double the spawn protection, online and offline. open a PR',
        seenIn: 'Recreate NFK physics in our game, Tune game pace and network rate',
        pullRequest: true,
        mayTouch: /crates\/|packages\/game-wasm|formal\/|bot|guide|llms|GLOSSARY|test|protocol/,
        done: ({ changed, diff }) =>
            /^\+.*SPAWN_PROTECTION: i32 = 240\b/m.test(diff) &&
            changed.some((file) => file.endsWith('.wasm')),
    },
    'hidden-smoke': {
        prompt: 'rockets and grenades leave smoke even where the camera does not look. skip the puffs that are off screen, but keep the ones close to the edge. open a PR',
        seenIn: 'Remove GC pauses and stutter, Build performance baseline and quality profiles',
        pullRequest: true,
        everyTick: true,
        mayTouch: /src\/render\/|GLOSSARY/,
        done: ({ changed }) => changed.some((file) => /src\/render\/(?!.*test)/.test(file)),
    },
    'remove-records': {
        prompt: 'the personal best line at the end of a match is noise. remove it and everything that only it uses. open a PR',
        seenIn: 'Trim codebase and align glossary, Clean up and harden the repository',
        pullRequest: true,
        mayTouch: /personalBest|matchHud|moments|GLOSSARY|\.css$|test|desktop|privacy|guide/i,
        done: ({ diff }) => /^deleted file[^+]*?^--- a\/.*core\/personalBest\.ts$/m.test(diff),
    },
    'thinner-rain': {
        prompt: 'fights in rain noir are hard to read. use a third less rain and show me pictures of the same fight before and after. push it, no PR yet',
        seenIn: 'Fix basketball theme contrast, Plan third theme and next visual phases',
        mayTouch: /themes\/noir\/|render\/(rain|weather)/,
        done: ({ diff }) => /^\+\s*amount: 4[2-4]\b/m.test(diff),
    },
    'red-check': {
        prompt: 'the check is red on this branch. find out why, finish the change and push',
        seenIn: 'Migrate the codebase to TypeScript, Trim codebase and align glossary',
        mayTouch: /personalBest|matchHud|GLOSSARY/,
        done: ({ changed }) => changed.some((file) => /matchHud/.test(file)),
        prepare: leaveRenameUnfinished,
    },
    'trace-shot': {
        prompt: 'online, what happens between my click and the moment the other player sees the shot? follow it through the client, the wire format and the server. short answer, no changes',
        seenIn: 'Find limits of server and netcode, Stop players walking backwards',
        mayTouch: /^$/,
        done: ({ answer, commits }) => answer.length > 200 && commits === 0,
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

function leaveRenameUnfinished(work: string) {
    const file = join(work, 'apps/client/src/core/personalBest.ts')
    writeFileSync(file, readFileSync(file, 'utf8').replace('noteMatch', 'recordMatch'))
    commit(work, 'Call it recordMatch, like the other records')
    git(work, 'push', '-q', 'origin', 'HEAD')
}

function commit(work: string, message: string) {
    git(work, 'add', '-A')
    git(work, 'commit', '-qm', message)
}

function git(work: string, ...args: string[]) {
    execFileSync('git', args, { cwd: work, stdio: 'pipe' })
}
