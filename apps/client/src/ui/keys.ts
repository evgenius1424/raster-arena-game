export function isKey({ key, code }: KeyboardEvent, letter: string) {
    const typed = key.toLowerCase()
    return typed === letter || (typed > '~' && code === `Key${letter.toUpperCase()}`)
}

export function isTyping({ target }: KeyboardEvent) {
    const tag = (target as HTMLElement | null)?.tagName
    return tag === 'INPUT' || tag === 'TEXTAREA'
}
