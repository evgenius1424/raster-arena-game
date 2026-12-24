import { isLevel } from '../bot/levels'
import { MAX_BOTS } from '../bot/params'
import { Settings } from '../core/settings'

const DEFAULT_BOTS = 2

export function syncUrl(values) {
    const params = new URLSearchParams(location.search)
    for (const [key, value] of Object.entries(values)) {
        if (value === null) params.delete(key)
        else params.set(key, value)
    }
    history.replaceState(null, '', `?${params}`)
}

export function readMatchParams() {
    const params = new URLSearchParams(location.search)
    const number = (key) => Math.max(0, Math.floor(Number(params.get(key)) || 0))
    return [
        params.get('mode') ?? 'practice',
        { timeLimitS: number('time'), fragLimit: number('frags') },
    ]
}

export function readBotLevel() {
    const level = new URLSearchParams(location.search).get('level')
    return isLevel(level) ? level : Settings.botLevel
}

export function readBotCount() {
    const raw = new URLSearchParams(location.search).get('bots')
    const value = raw === null ? DEFAULT_BOTS : Number(raw)
    return Number.isFinite(value) && value >= 0
        ? Math.min(Math.floor(value), MAX_BOTS)
        : DEFAULT_BOTS
}
