// Math.hypot allocates on every call in V8, so per-frame code measures with this.
export function hypot(x: number, y: number) {
    return Math.sqrt(x * x + y * y)
}
