import assert from 'node:assert/strict'
import { test } from 'node:test'

const posted = []
let worker

globalThis.OffscreenCanvas = class {}
globalThis.Worker = class {
    constructor() {
        worker = this
    }
    postMessage(job) {
        posted.push(job.themeId)
    }
    terminate() {}
}
const { bakeAhead, isBaking, keepBakes, takeBake } = await import('./bakeAhead')

test('results that are no longer wanted are freed, even while they bake', async () => {
    const first = bakeAhead(job('foundry'))
    finish('foundry art')
    await first
    const second = bakeAhead(job('noir'))
    keepBakes([job('foundry')])
    finish('noir art')
    await second
    assert.equal(takeBake(job('noir')), undefined)
    keepBakes([])
    assert.equal(takeBake(job('foundry')), undefined)
    posted.length = 0
})

test('a newer request replaces the waiting one, and each result is taken once', async () => {
    const first = bakeAhead(job('foundry'))
    const skipped = bakeAhead(job('noir'))
    const wanted = bakeAhead(job('sakura'))
    await skipped
    finish('foundry art')
    await first
    assert.deepEqual(posted, ['foundry', 'sakura'])
    finish('sakura art')
    await wanted
    assert.equal(isBaking(), false)
    assert.equal(takeBake(job('noir')), undefined)
    assert.equal(takeBake(job('sakura')), 'sakura art')
    assert.equal(takeBake(job('sakura')), undefined)
    assert.equal(takeBake({ ...job('foundry'), density: 3 }), undefined)
})

test('a failed worker lets every caller bake on its own thread', async () => {
    const running = bakeAhead(job('wizard'))
    const waiting = bakeAhead(job('buzzer'))
    worker.onmessage({ data: { error: 'no canvas' } })
    await Promise.all([running, waiting, bakeAhead(job('wedding'))])
    assert.equal(isBaking(), false)
    assert.equal(posted.at(-1), 'wizard')
})

function finish(art) {
    worker.onmessage({ data: { art } })
}

function job(themeId) {
    return { themeId, text: '0', seed: 1, density: 2, layered: false }
}
