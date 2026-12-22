let source = () => performance.now()

export function now() {
    return source()
}

export function setClock(fn) {
    source = fn
}

export function drawTimed(list, draw) {
    const time = now()
    for (let i = list.length - 1; i >= 0; i--) {
        const item = list[i]
        const first = item.started == null
        if (first) item.started = time
        const elapsed = (time - item.started) * 0.06
        if (elapsed + 1e-8 >= item.life) {
            list.copyWithin(i, i + 1)
            list.pop()
            continue
        }
        item.age = Math.min(item.life, 1 + elapsed)
        draw(item, first)
    }
}
