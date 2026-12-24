const store = new Map<string, string>()
const page = globalThis as unknown as Record<string, unknown>
const element = () => null

page.localStorage ??= {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: unknown) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
}
page.document ??= {
    addEventListener() {},
    getElementById: element,
    querySelector: element,
    pointerLockElement: null,
}
page.window ??= globalThis
page.addEventListener ??= () => {}
page.removeEventListener ??= () => {}
page.location ??= { search: '' }
page.history ??= { replaceState() {} }
