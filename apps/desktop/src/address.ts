export const HOME = 'https://raster-arena.vercel.app'
export const SCHEME = 'raster-arena'

export function gameAddress(link: string) {
    const url = parse(link)
    if (!url) return null
    const isGame = url.protocol === `${SCHEME}:` || (url.origin === HOME && url.pathname === '/')
    return isGame ? `${HOME}/${url.search}${url.hash}` : null
}

export function webAddress(link: string) {
    const url = parse(link)
    return url?.protocol === 'https:' ? url.href : null
}

export function findLink(args: string[]) {
    return args.find((arg) => arg.startsWith(`${SCHEME}:`)) ?? null
}

function parse(link: string) {
    return URL.canParse(link) ? new URL(link) : null
}
