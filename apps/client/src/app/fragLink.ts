import { siteOrigin } from '../core/site'
import { Map as ArenaMap } from '../game/map'
import { openReplay, type Replay } from '../game/replay'
import { activeTheme } from '../themes/active'

export const MAX_LINK_LENGTH = 2000

const KEY = 'frag'

export function hasFragLink() {
    return location.hash.startsWith(`#${KEY}=`)
}

export function forgetFragLink() {
    if (hasFragLink()) history.replaceState(null, '', location.pathname + location.search)
}

export function openFragLink(): Replay | null {
    try {
        if (!ArenaMap.getText()) return null
        return openReplay(fromBase64(location.hash.slice(KEY.length + 2, MAX_LINK_LENGTH)))
    } catch {
        return null
    }
}

export function fragLink(replay: Replay, map: string) {
    const place = new URLSearchParams({ theme: activeTheme.id, mapfile: map })
    const start = `${siteOrigin()}/?${place}#${KEY}=`
    const code = replay.code(Math.floor(((MAX_LINK_LENGTH - start.length) * 3) / 4))
    return code ? start + toBase64(code) : null
}

function toBase64(bytes: Uint8Array) {
    const text = btoa(String.fromCharCode(...bytes))
    return text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function fromBase64(text: string) {
    const plain = atob(text.replaceAll('-', '+').replaceAll('_', '/'))
    return Uint8Array.from(plain, (letter) => letter.charCodeAt(0))
}
