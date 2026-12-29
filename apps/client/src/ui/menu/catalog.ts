import { LEVELS } from '../../bot/levels'
import { MAX_BOTS } from '../../bot/params'

export type QuickStart = {
    mode?: string
    map?: string
    theme?: string
    bots?: number
    level?: string
    online?: boolean
}

export const QUICK_MATCH = { mode: 'ffa', limits: { timeLimitS: 300, fragLimit: 10 } }

export const MODES = [
    {
        id: 'quick',
        name: 'Quick Match',
        blurb: 'You against the bots',
        length: 'First to 10 frags',
        words: ['short', 'fast'],
    },
    {
        id: 'practice',
        name: 'Practice',
        blurb: 'No clock, no pressure',
        length: 'Endless',
        words: ['warmup', 'training', 'solo'],
    },
    {
        id: 'ffa',
        name: 'Free-for-all',
        blurb: 'Everyone for themselves',
        length: '8 min · 25 frags',
        words: ['ffa', 'free', 'deathmatch', 'dm'],
    },
    {
        id: 'duel',
        name: 'Duel',
        blurb: 'One on one',
        length: '10 min',
        words: ['1v1', '1on1'],
    },
    {
        id: 'team',
        name: 'Team Deathmatch',
        blurb: 'Red against blue',
        length: '10 min · 50 frags',
        words: ['tdm', 'teams', 'red', 'blue'],
    },
    {
        id: 'rail',
        name: 'Rail Arena',
        blurb: 'Rail only, one hit kills',
        length: '5 min · 30 frags',
        words: ['lance', 'railgun', 'instagib', 'sniper'],
    },
    {
        id: 'arena',
        name: 'Arena',
        blurb: 'Every weapon, one life a round',
        length: 'First to 5 rounds',
        words: ['rounds', 'clan'],
    },
]

// Layouts, except caldera, are tributes to Need For Kill maps, with items and spawns added or moved:
// crucible: "Ground Zero" by virus
// spire: "More Frags & Martini" by Virus
// bornagain: "Born Again" by 3d[Power]
// facecontrol: "FaceControl" by S^2_12z and PsY
// overlook: "Rail Arena" by mkl
export const MAPS = [
    { id: 'crucible', name: 'Crucible', blurb: 'Tight and vertical', size: '2–6 players' },
    { id: 'spire', name: 'Spire', blurb: 'Tall, with long drops', size: '2–8 players' },
    {
        id: 'bornagain',
        name: 'Born Again',
        blurb: 'Two towers and a low road',
        size: '2–6 players',
    },
    { id: 'facecontrol', name: 'FaceControl', blurb: 'Ledges all the way up', size: '2–6 players' },
    {
        id: 'overlook',
        name: 'Overlook',
        blurb: 'Open air, made for rails',
        size: '2–6 players',
    },
    {
        id: 'caldera',
        name: 'Caldera',
        blurb: 'A long fall to the lava lake',
        size: '3–8 players',
    },
]

export const LOOK_NAMES = ['Standard', 'Ponytail', 'Heavy', 'Topknot']
export const COLOR_NAMES = ['Blue', 'Red', 'White', 'Purple', 'Orange', 'Green']

export const THEME_NOTES: Record<string, string> = {
    foundry: 'Soldiers, steel and rockets',
    wizard: 'Elves, witches and a dragon moon',
    noir: 'Trench coats, brass and rain',
    christmas: 'Santas, snowmen and fairy lights',
    sakura: 'Samurai, ninja and falling petals',
    folklore: 'Heroes, bears and the firebird',
    fortissimo: 'An orchestra at war, always in key',
    wedding: 'Cake, champagne and an uninvited ex',
    buzzer: 'One second left, and the fans join in',
    coral: 'A drowned city, armed by the deep',
    pizza: 'Naples, a volcano and far too much cheese',
}

export const SOLO_MODES = ['quick', 'practice']
const ONLINE_WORDS = ['friends', 'friend', 'online', 'invite', 'host', 'multiplayer']
const FILLER = [
    'play',
    'start',
    'on',
    'in',
    'with',
    'vs',
    'versus',
    'against',
    'and',
    'map',
    'mode',
    'bot',
    'bots',
]
const MIN_PREFIX = 3
const LEVEL_WORDS = LEVELS.flatMap(({ id, words }) => [id, ...words])
const COUNTED_LEVEL = new RegExp(
    `(\\d+)\\s*(${LEVEL_WORDS.join('|')})(?:e?s)?(?:\\s+bots?)?\\b`,
    'g',
)

export function modeOf(id: string) {
    return MODES.find((mode) => mode.id === id) ?? MODES[0]!
}

export function mapName(id: string) {
    return MAPS.find((map) => map.id === id)?.name ?? id
}

export function onlineMode(id: string) {
    return SOLO_MODES.includes(id) ? 'ffa' : id
}

export function mapAfter(id: string, direction = 1): string {
    const ids = MAPS.map((map) => map.id)
    return cycle(ids, id, direction)
}

export function cycle<T>(list: readonly T[], current: T, direction: number) {
    return list[(list.indexOf(current) + direction + list.length) % list.length]!
}

export function parseQuickStart(
    query: string,
    themes: { id: string; name: string }[],
): QuickStart | null {
    const quickStart: QuickStart = {}
    const words = query
        .toLowerCase()
        .replace(COUNTED_LEVEL, '$1bots $2')
        .replace(/(\d+)\s*bots?\b/g, '$1bots')
        .replace(/\bno bots?\b/g, '0bots')
        .split(/[\s,+]+/)
        .filter((word) => word && !FILLER.includes(word))
    for (const word of words) {
        const bots = /^(\d+)bots$/.exec(word)
        if (bots) quickStart.bots = Math.min(MAX_BOTS, Number(bots[1]))
        else if (ONLINE_WORDS.includes(word)) quickStart.online = true
        else if (!assign(quickStart, word, themes)) return null
    }
    const parts = Object.keys(quickStart).length
    return parts > 1 || quickStart.bots !== undefined ? quickStart : null
}

export function parseInvite(query: string) {
    if (!/[?&]join=/.test(query)) return null
    const params = new URLSearchParams(query.slice(query.indexOf('?') + 1).trim())
    const code = params.get('join')
    if (!code || !/^[a-z0-9]{4,12}$/i.test(code)) return null
    return params.get('via') === 'server' ? `join=${code}&via=server` : `join=${code}`
}

export function matchRows<T extends { label: string; keywords?: string[] }>(
    query: string,
    rows: T[],
): T[] {
    return rows
        .map((row) => ({ row, score: scoreMatch(query, row.label, row.keywords) }))
        .filter(({ score }) => score > 0)
        .sort((a, b) => b.score - a.score)
        .map(({ row }) => row)
}

export function scoreMatch(query: string, label: string, keywords: string[] = []) {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return 1
    const name = label.toLowerCase()
    const names = split(name)
    const extra = keywords.flatMap((keyword) => split(keyword.toLowerCase()))
    let score = name === query.toLowerCase().trim() ? 1 : 0.9
    for (const word of words) {
        if (name.startsWith(word)) continue
        if (names.some((part) => part.startsWith(word))) score *= 0.8
        else if (extra.some((part) => part.startsWith(word))) score *= 0.5
        else return 0
    }
    return score
}

function assign(quickStart: QuickStart, word: string, themes: { id: string; name: string }[]) {
    const mode =
        MODES.find((m) => m.id === word || m.words.includes(word)) ??
        MODES.find((m) => hits(word, [...split(m.name.toLowerCase()), ...m.words]))
    if (mode && (!quickStart.mode || quickStart.mode === mode.id)) {
        quickStart.mode = mode.id
        return true
    }
    if (quickStart.mode && hits(word, split(modeOf(quickStart.mode).name.toLowerCase())))
        return true
    const level = LEVELS.find((l) => hits(word, [l.id, ...l.words]))
    if (level) {
        quickStart.level = level.id
        return true
    }
    const map = MAPS.find((m) => hits(word, [m.id]))
    if (map) quickStart.map = map.id
    const theme = map
        ? null
        : themes.find((t) => hits(word, [t.id, ...split(t.name.toLowerCase())]))
    if (theme) quickStart.theme = theme.id
    return !!map || !!theme
}

function hits(word: string, names: string[]) {
    return names.some(
        (name) => name === word || (word.length >= MIN_PREFIX && name.startsWith(word)),
    )
}

function split(text: string) {
    return text.split(/[\s-]+/).filter(Boolean)
}
