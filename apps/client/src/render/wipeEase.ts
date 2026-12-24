const [X1, Y1, X2, Y2] = [0.45, 0.05, 0.25, 1]
const STEPS = 20

export function easeWipe(t: number) {
    let low = 0
    let high = 1
    for (let i = 0; i < STEPS; i++) {
        const mid = (low + high) / 2
        if (bezier(mid, X1, X2) < t) low = mid
        else high = mid
    }
    return bezier((low + high) / 2, Y1, Y2)
}

function bezier(s: number, a: number, b: number) {
    const rest = 1 - s
    return 3 * rest * rest * s * a + 3 * rest * s * s * b + s * s * s
}
