import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import '../wasm/forTests'
import { Map } from './map'

const caldera = readFileSync(new URL('../../public/maps/caldera.txt', import.meta.url), 'utf8')

test('items sit where the map text puts them, with their effect and respawn time', () => {
    Map.loadFromText(caldera)
    const lines = caldera.split('\n')
    const find = (type: string) => Map.getItems().find((item) => item.type === type)!
    const bfg = find('weapon_bfg')
    assert.equal(lines[bfg.row][bfg.col], 'B')
    assert.deepEqual(bfg.effect, { kind: 'weapon', weaponId: 8 })
    assert.equal(bfg.respawnTicks, 1500)
    assert.equal(find('weapon_rail').respawnTicks, 400)
    assert.deepEqual(find('health100').effect, { kind: 'health', amount: 100, max: 200 })
})
