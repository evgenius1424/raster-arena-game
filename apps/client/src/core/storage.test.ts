import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localStore } from './storage'

test('blocked storage reads as empty and never throws', (t) => {
    const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    t.after(() => {
        if (before) Object.defineProperty(globalThis, 'localStorage', before)
        else Reflect.deleteProperty(globalThis, 'localStorage')
    })
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        get() {
            throw new Error('denied')
        },
    })
    localStore.setItem('volume', '1')
    localStore.removeItem('volume')
    assert.equal(localStore.getItem('volume'), null)
})
