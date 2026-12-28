import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
    initSync,
    WasmSim,
    WasmHost,
    map_view,
    map_fingerprint,
    wasm_decode_server_message,
    wasm_encode_hello,
    wasm_encode_join_room,
} from '@game/game-wasm'

const pkg = new URL('../../../../packages/game-wasm/', import.meta.url)
initSync({ module: readFileSync(new URL('pkg/game_bg.wasm', pkg)) })
const expected = JSON.parse(readFileSync(new URL('parity-fixture.json', pkg), 'utf8')) as Record<
    string,
    number[]
>
const map = readFileSync(new URL('../../public/maps/caldera.txt', import.meta.url), 'utf8')

for (const [mode, checksums] of Object.entries(expected)) {
    test(`native Rust and shipped WebAssembly agree in ${mode}`, () => {
        const sim = new WasmSim(map, 'caldera', 'parity', 50)
        try {
            sim.set_recipe(mode, 15, 5)
            for (let id = 1; id <= 2; id++) {
                assert.ok(sim.join(id, 'player'))
                sim.set_ready(id, true)
            }
            for (let tick = 1; tick <= 1500; tick++) {
                for (let id = 1; id <= 2; id++) {
                    const left = (Math.floor(tick / 40) + id) % 2 === 0
                    const keys = (left ? 4 : 8) | (tick % 23 < 12 ? 1 : 0) | (tick % 43 < 7 ? 2 : 0)
                    sim.drive(
                        id,
                        keys,
                        tick % 10 < 8,
                        Math.fround(tick * Math.fround(0.013)),
                        left,
                        tick % 37 === 0 ? Math.floor(tick / 37) % 9 : -1,
                        0,
                    )
                }
                sim.step()
                if (tick % 500 === 0)
                    assert.equal(sim.checksum(), checksums[tick / 500 - 1], `tick ${tick}`)
            }
        } finally {
            sim.free()
        }
    })
}

test('map geometry and item order come from Rust even for Unicode and ragged rows', () => {
    const parsed = JSON.parse(map_view('0😀B0\r\n0h\r\n'))
    assert.deepEqual([parsed.rows, parsed.cols], [2, 4])
    assert.deepEqual(parsed.tiles, [1, 0, 0, 1, 1, 0, 0, 0])
    assert.deepEqual(
        parsed.items.map((item: { kind: string; row: number; col: number; active: boolean }) => [
            item.kind,
            item.row,
            item.col,
            item.active,
        ]),
        [
            ['WeaponBfg', 0, 2, false],
            ['Health25', 1, 1, true],
        ],
    )
})

test('a host advertises the exact map revision before a replica can join', () => {
    const host = new WasmHost(map, 'caldera', 'parity', 8)
    try {
        host.connect(1)
        host.receive(1, wasm_encode_hello('test'))
        host.receive(1, wasm_encode_join_room('parity', 'caldera'))
        const bytes = host.drain()
        const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
        let room
        for (let at = 0; at < bytes.length;) {
            const length = view.getUint32(at + 5, true)
            const message = wasm_decode_server_message(bytes.subarray(at + 9, at + 9 + length))
            if (message?.type === 'room_state') room = message
            at += 9 + length
        }
        assert.equal(room?.map_hash, map_fingerprint(map))
        assert.equal(map_fingerprint(map.replaceAll('\n', '\r\n')), room.map_hash)
        assert.notEqual(map_fingerprint(map.replace('0', ' ')), room.map_hash)
    } finally {
        host.free()
    }
})
