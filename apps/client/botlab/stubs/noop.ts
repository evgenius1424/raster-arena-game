const noop = () => {}
const handler = {
    get: (_: object, key: string | symbol) => (key === '__esModule' ? false : noop),
}

export const Render = new Proxy({}, handler)
export const Sound = new Proxy({}, handler)
