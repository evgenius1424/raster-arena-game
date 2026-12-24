import { getTheme, listThemes } from './index'
import { localStore } from '../core/storage'

const STORAGE_KEY = 'ra-theme'
const listeners = new Set<() => void>()

export let activeTheme = getTheme(readThemeId())
let savedId = activeTheme.id

export function setActiveTheme(id: string) {
    const next = getTheme(id)
    if (next === activeTheme) return
    activeTheme = next
    for (const fn of listeners) fn()
}

export function savedThemeId() {
    return savedId
}

export function saveTheme(id: string) {
    savedId = id
    localStore.setItem(STORAGE_KEY, id)
    const url = new URL(location.href)
    if (!url.searchParams.has('theme')) return
    url.searchParams.set('theme', id)
    history.replaceState(history.state, '', url)
}

export function onThemeChange(fn: () => void) {
    listeners.add(fn)
    return () => listeners.delete(fn)
}

function readThemeId() {
    const params = new URLSearchParams(location.search)
    if (params.has('theme') || params.has('bench')) return params.get('theme')
    const saved = localStore.getItem(STORAGE_KEY)
    return listThemes().some((theme) => theme.id === saved) ? saved : null
}
