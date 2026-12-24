function percentile(sorted: number[], p: number) {
    if (!sorted.length) return 0
    return sorted[
        Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
    ]
}

export function summarize(values: number[]) {
    const sorted = [...values].sort((a, b) => a - b)
    const mean = values.reduce((sum, v) => sum + v, 0) / (values.length || 1)
    return {
        mean: round(mean),
        p50: round(percentile(sorted, 50)),
        p95: round(percentile(sorted, 95)),
        p99: round(percentile(sorted, 99)),
        max: round(sorted.at(-1) ?? 0),
    }
}

export function countOver(values: number[], limit: number) {
    return values.reduce((n, v) => n + (v > limit ? 1 : 0), 0)
}

export function round(value: number, digits = 3) {
    const k = 10 ** digits
    return Math.round(value * k) / k
}
