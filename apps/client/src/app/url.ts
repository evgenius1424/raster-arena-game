import { isLevel } from '../bot/levels'
import { MAX_BOTS } from '../bot/params'
import type { Limits } from '../game/match'
import { Settings } from '../core/settings'

const DEFAULT_BOTS = 2

export function syncUrl(values: Record<string, string | null>) {
    const params = new URLSearchParams(location.search)
    for (const [key, value] of Object.entries(values)) {
        if (value === null) params.delete(key)
        else params.set(key, value)
    }
    history.replaceState(null, '', `?${params}`)
}

export function readMatchParams(): { mode: string; limits: Limits } {
    const params = new URLSearchParams(location.search)
    const number = (key: string) => Math.max(0, Math.floor(Number(params.get(key)) || 0))
    const limits = { timeLimitS: number('time'), fragLimit: number('frags') }
    const limited = limits.timeLimitS > 0 || limits.fragLimit > 0
    return { mode: params.get('mode') ?? (limited ? 'ffa' : 'quick'), limits }
}

export function readBotLevel() {
    const level = new URLSearchParams(location.search).get('level')
    return level && isLevel(level) ? level : Settings.botLevel
}

export function readBotCount() {
    const raw = new URLSearchParams(location.search).get('bots')
    const value = raw === null ? DEFAULT_BOTS : Number(raw)
    return Number.isFinite(value) && value >= 0
        ? Math.min(Math.floor(value), MAX_BOTS)
        : DEFAULT_BOTS
}
