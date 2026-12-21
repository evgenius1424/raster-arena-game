let source = () => performance.now()

export function now() {
    return source()
}

export function setClock(fn) {
    source = fn
}
