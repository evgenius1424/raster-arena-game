;((desktop) => {
    const { saved } = desktop
    let { fullscreen } = desktop
    const send = (message) => window.webkit.messageHandlers.desktop.postMessage(message)
    const { setItem, removeItem } = Storage.prototype
    let locked = null

    for (const key in saved) setItem.call(localStorage, key, saved[key])
    Storage.prototype.setItem = function (key, value) {
        setItem.call(this, key, value)
        if (this === localStorage) send({ do: 'save', key: String(key), value: String(value) })
    }
    Storage.prototype.removeItem = function (key) {
        removeItem.call(this, key)
        if (this === localStorage) send({ do: 'save', key: String(key) })
    }

    Object.defineProperty(Document.prototype, 'pointerLockElement', { get: () => locked })
    Element.prototype.requestPointerLock = function () {
        if (locked !== this) {
            lock(this)
            send({ do: 'lock' })
        }
        return Promise.resolve()
    }
    Document.prototype.exitPointerLock = () => {
        if (!locked) return
        send({ do: 'release' })
        lock(null)
    }

    window.desktop = {
        isFullscreen: () => fullscreen,
        toggleFullscreen: () => send({ do: 'fullscreen' }),
        changed(what, on) {
            if (what === 'mouse') return locked && lock(null)
            fullscreen = on
            window.dispatchEvent(new Event('desktopfullscreen'))
        },
        moved(movementX, movementY) {
            locked?.dispatchEvent(
                new MouseEvent('mousemove', { bubbles: true, movementX, movementY }),
            )
        },
    }

    function lock(element) {
        locked = element
        queueMicrotask(() => document.dispatchEvent(new Event('pointerlockchange')))
    }
})(window.desktopState)
