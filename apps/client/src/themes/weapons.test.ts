import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { arsenal as buzzer } from './buzzer/weapons'
import { arsenal as christmas } from './christmas/weapons'
import { arsenal as coral } from './coral/weapons'
import { arsenal as noir } from './noir/weapons'
import { arsenal as folklore } from './folklore/weapons'
import { arsenal as fortissimo } from './fortissimo/weapons'
import { arsenal as pizza } from './pizza/weapons'
import { arsenal as sakura } from './sakura/weapons'
import { arsenal as wedding } from './wedding/weapons'
import { arsenal as wizard } from './wizard/weapons'

const wasm = new URL('../../../../packages/game-wasm/pkg/game_bg.wasm', import.meta.url)

test('every weapon reaches the muzzle the simulation fires from, with its hands behind it', async () => {
    const { get_barrel_length, get_weapon_count, initSync } = await import('@game/game-wasm')
    initSync({ module: readFileSync(wasm) })
    for (const arsenal of [
        christmas,
        noir,
        sakura,
        folklore,
        fortissimo,
        wedding,
        buzzer,
        coral,
        pizza,
        wizard,
    ]) {
        assert.equal(arsenal.length, get_weapon_count())
        for (const [id, { width, sockets }] of arsenal.entries()) {
            const { rearGrip, frontGrip, muzzle } = sockets
            assert.equal(muzzle.x - rearGrip.x, get_barrel_length(id))
            assert.ok(rearGrip.x >= 0 && muzzle.x < width)
            if (frontGrip) assert.ok(frontGrip.x > rearGrip.x && frontGrip.x < muzzle.x)
        }
    }
})
