import type { ScoreFace, ScoreSide } from '../themes/types'

export interface Standing {
    name: string
    local: boolean
    frags: number
    rounds: number
}

export interface MatchView {
    phase: string
    leftMs: number | null
    fragLimit: number
    teams: boolean
    teamScores: [number, number]
    rules: { rounds: boolean }
    drain: boolean
}

export const URGENT_MS = 10_000
const LABEL_LENGTH = 9

export function scoreFace(match: MatchView, standings: Standing[]): ScoreFace {
    const over = match.phase === 'ended'
    return {
        clock: clockText(match),
        urgent: isUrgent(match),
        over,
        sides: match.teams ? teamSides(match) : playerSides(match, standings),
    }
}

export function isUrgent({ phase, leftMs, drain }: MatchView) {
    return (
        phase === 'overtime' ||
        drain ||
        (phase === 'live' && leftMs !== null && leftMs <= URGENT_MS)
    )
}

function clockText(match: MatchView) {
    const { phase, leftMs, drain } = match
    if (phase === 'ended') return '0:00'
    if (phase === 'overtime' || drain) return 'OT'
    if (phase === 'warmup') return 'WARM-UP'
    if (leftMs === null) return '0:01'
    if (phase === 'countdown') return String(Math.ceil(leftMs / 1000))
    if (isUrgent(match)) return (Math.ceil(leftMs / 100) / 10).toFixed(1)
    const total = Math.ceil(leftMs / 1000)
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function teamSides({ teamScores: [red, blue], fragLimit }: MatchView): [ScoreSide, ScoreSide] {
    return [side('RED', red, blue, fragLimit), side('BLUE', blue, red, fragLimit)]
}

function playerSides(match: MatchView, standings: Standing[]): [ScoreSide, ScoreSide] {
    const { rules, fragLimit } = match
    const score = (s?: Standing) => (s ? (rules.rounds ? s.rounds : s.frags) : 0)
    const ranked = [...standings].sort((a, b) => score(b) - score(a))
    const home = ranked.find((s) => s.local) ?? ranked[0]
    const away = ranked.find((s) => s !== home)
    const limit = rules.rounds ? 0 : fragLimit
    return [
        side(home?.local ? 'YOU' : label(home), score(home), score(away), limit),
        side(label(away), score(away), score(home), limit),
    ]
}

function side(label: string, score: number, rival: number, limit: number): ScoreSide {
    const fill = limit > 0 ? score / limit : score > rival ? 1 : 0
    return { label, score, fill: Math.max(0, Math.min(1, fill)) }
}

function label(standing?: Standing) {
    if (!standing) return 'AWAY'
    const name = standing.name.trim()
    const short = name.length > LABEL_LENGTH ? name.split(/\s+/).at(-1)! : name
    return short.toUpperCase().slice(0, LABEL_LENGTH)
}
