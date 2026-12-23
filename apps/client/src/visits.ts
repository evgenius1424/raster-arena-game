import { inject } from '@vercel/analytics'

export function countVisit() {
    if (!location.hostname.endsWith('.vercel.app')) return
    inject({ beforeSend: (event) => ({ ...event, url: withoutRoomCode(event.url) }) })
}

function withoutRoomCode(url: string) {
    return url.split(/[?#]/)[0]
}
