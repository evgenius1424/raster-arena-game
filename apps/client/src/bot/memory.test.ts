import test from 'node:test'
import assert from 'node:assert/strict'
import { Memory } from './memory'
import type { NavGraph } from './nav/graph'

const graph = { nodes: [0, 60, 400].map((x, id) => ({ id, x, y: 0 })) } as unknown as NavGraph

test('a bot remembers where it got hurt, most of all close by', () => {
    const memory = new Memory()
    memory.mark(graph, { x: 0, y: 0 }, 1)
    assert.ok(memory.at(graph, 0) > memory.at(graph, 1))
    assert.ok(memory.at(graph, 1) > 0)
    assert.equal(memory.at(graph, 2), 0)
})

test('memories fade, and belong to one map', () => {
    const memory = new Memory()
    memory.mark(graph, { x: 0, y: 0 }, 1)
    const fresh = memory.at(graph, 0)
    for (let tick = 0; tick < 3000; tick++) memory.step()
    assert.ok(memory.at(graph, 0) < fresh / 2)
    assert.equal(memory.at({ ...graph }, 0), 0)
})
