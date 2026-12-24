const gameTime = () => (heldAt ?? performance.now()) - heldFor
let source = gameTime
let heldAt: number | null = null
let heldFor = 0

export interface Timed {
    life: number
    started?: number | null
    age?: number
}

export function now() {
    return source()
}

// Runs on while the game is paused, for menu effects such as a wipe.
export function screenNow() {
    return source === gameTime ? performance.now() : source()
}

export function holdClock(hold: boolean) {
    if (hold === (heldAt !== null)) return
    if (heldAt !== null) heldFor += performance.now() - heldAt
    heldAt = hold ? performance.now() : null
}

export function setClock(fn: () => number) {
    source = fn
}

export function resetClock() {
    source = gameTime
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
