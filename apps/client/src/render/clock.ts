const realTime = () => performance.now()
let source = realTime

export interface Timed {
    life: number
    started?: number | null
    age?: number
}

export function now() {
    return source()
}

export function setClock(fn: () => number) {
    source = fn
}

export function resetClock() {
    source = realTime
}

export function drawTimed<T extends Timed>(list: T[], draw: (item: T, first: boolean) => void) {
    const time = now()
    for (let i = list.length - 1; i >= 0; i--) {
        const item = list[i]
        const first = item.started == null
        if (first) item.started = time
        const elapsed = (time - item.started!) * 0.06
        if (elapsed + 1e-8 >= item.life) {
            list.splice(i, 1)
            continue
        }
        item.age = Math.min(item.life, 1 + elapsed)
        draw(item, first)
    }
}
