import { localStore } from './storage'

export interface MatchFacts {
    mode: string
    shots: number
    hits: number
    bestRun: number
}

interface Best {
    accuracy?: number
    run?: number
}

type Store = Pick<Storage, 'getItem' | 'setItem'>

const SHOTS_TO_JUDGE_AIM = 30

const KEY = 'ra-bests'

export function noteMatch(facts: MatchFacts, store: Store = localStore) {
    const bests = read(store)
    const before = bests[facts.mode] ?? {}
    const accuracy =
        facts.shots >= SHOTS_TO_JUDGE_AIM ? Math.round((facts.hits / facts.shots) * 100) : 0
    bests[facts.mode] = {
        accuracy: Math.max(before.accuracy ?? 0, accuracy),
        run: Math.max(before.run ?? 0, facts.bestRun),
    }
    store.setItem(KEY, JSON.stringify(bests))
    return praise(before, accuracy, facts)
}

function praise(before: Best, accuracy: number, { hits, bestRun }: MatchFacts) {
    if (before.accuracy && accuracy > before.accuracy)
        return `Your sharpest match yet: ${accuracy}%, up from ${before.accuracy}%`
    if (before.run && bestRun > before.run)
        return `Your longest run yet: ${bestRun} frags in one life, up from ${before.run}`
    if (bestRun > 1) return `Your best life: ${bestRun} frags`
    if (hits > 0) return `You landed ${hits} hit${hits === 1 ? '' : 's'}`
    return ''
}

function read(store: Store): Record<string, Best> {
    try {
        return JSON.parse(store.getItem(KEY) ?? '{}') ?? {}
    } catch {
        return {}
    }
}
