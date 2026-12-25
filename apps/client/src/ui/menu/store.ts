import { useSyncExternalStore } from 'react'
import type { Page } from './types'

export const menu = { open: false, page: 'root' as Page, toast: '' }

const TOAST_MS = 1600
const listeners = new Set<() => void>()
let version = 0
let openVersion = 0
let toastTimer = 0

export function refresh() {
    version++
    if (menu.open) openVersion = version
    for (const fn of listeners) fn()
}

export function toast(text: string) {
    menu.toast = text
    window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
        menu.toast = ''
        refresh()
    }, TOAST_MS)
    refresh()
}

export function useMenu() {
    useSyncExternalStore(subscribe, () => version)
    return menu
}

// The closed menu stays built, so it must not redraw during a match.
export function useOpenMenu() {
    const open = useSyncExternalStore(subscribe, () => menu.open)
    return { open, version: useSyncExternalStore(subscribe, () => openVersion) }
}

function subscribe(fn: () => void) {
    listeners.add(fn)
    return () => listeners.delete(fn)
}
