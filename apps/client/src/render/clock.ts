let source = () => performance.now()

export interface Timed {
    life: number
    started?: number | null
    age?: number
}

export type Aged<T extends Timed> = T & { age: number }

export function now() {
    return source()
}

export function setClock(fn: () => number) {
    source = fn
}

export function drawTimed<T extends Timed>(
    list: T[],
    draw: (item: Aged<T>, first: boolean) => void,
) {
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
        draw(Object.assign(item, { age: Math.min(item.life, 1 + elapsed) }), first)
    }
}
