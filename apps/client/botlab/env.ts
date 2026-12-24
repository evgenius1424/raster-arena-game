const store = new Map()
const element = () => null

globalThis.localStorage ??= {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
}
globalThis.document ??= {
    addEventListener() {},
    getElementById: element,
    querySelector: element,
    pointerLockElement: null,
}
globalThis.window ??= globalThis
globalThis.addEventListener ??= () => {}
globalThis.removeEventListener ??= () => {}
globalThis.location ??= { search: '' }
globalThis.history ??= { replaceState() {} }
