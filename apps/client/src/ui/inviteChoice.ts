import { localStore, sessionStore } from '../core/storage'
import { SITE } from '../core/site'
import { readRoomParams } from '../net/p2p/room'
import { canDownloadApp } from './desktopApp'

export type Place = 'app' | 'browser'

export const CREATED_KEY = 'ra-created'

const APP_SCHEME = 'raster-arena:'
const PLACE_KEY = 'ra-invite-place'
const BROWSER_ROOM_KEY = 'ra-browser-room'

export function asksWhereToPlay() {
    // The app always opens the website's own rooms, so a LAN or preview invite stays here.
    if (!canDownloadApp || location.origin !== SITE) return false
    const room = readRoomParams()
    if (!room || room.role === 'host') return false
    return ![BROWSER_ROOM_KEY, CREATED_KEY].some((key) => sessionStore.getItem(key) === room.code)
}

export function lastPlace(): Place {
    return localStore.getItem(PLACE_KEY) === 'app' ? 'app' : 'browser'
}

export function openInApp() {
    localStore.setItem(PLACE_KEY, 'app')
    location.href = appLink(location.search)
}

export function playInBrowser() {
    localStore.setItem(PLACE_KEY, 'browser')
    keepInBrowser(location.search)
}

export function keepInBrowser(search: string) {
    const room = readRoomParams(search)
    if (room) sessionStore.setItem(BROWSER_ROOM_KEY, room.code)
}

export function appLink(search: string) {
    return `${APP_SCHEME}//open/${search}`
}
