const noop = () => {}
const handler = { get: (_, key) => (key === '__esModule' ? false : noop) }

export const Render = new Proxy({}, handler)
export const Sound = new Proxy({}, handler)
export const ensureModelLoaded = async () => {}
export const loadAssets = async () => {}
