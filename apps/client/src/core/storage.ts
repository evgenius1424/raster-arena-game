export const localStore = guard(() => localStorage)
export const sessionStore = guard(() => sessionStorage)

// Browsers throw when a visitor blocks site data or the storage is full.
function guard(open: () => Storage) {
    const attempt = <T>(use: (storage: Storage) => T, fallback: T) => {
        try {
            return use(open())
        } catch {
            return fallback
        }
    }
    return {
        getItem: (key: string) => attempt((storage) => storage.getItem(key), null),
        setItem: (key: string, value: string) =>
            attempt((storage) => storage.setItem(key, value), undefined),
        removeItem: (key: string) => attempt((storage) => storage.removeItem(key), undefined),
    }
}
