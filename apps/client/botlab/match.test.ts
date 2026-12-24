import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadBundle } from './load.ts'
import type { Limits, Phase } from '../src/game/match'
import type { SimEvent } from '../src/net/protocol'

const lab = await loadBundle<typeof import('./arena')>('arena.ts')
const mapText = readFileSync(new URL('../public/maps/crucible.txt', import.meta.url), 'utf8')
const TICK_MS = 20

test('an offline rail match runs from warmup to a winner', () => {
    const game = play('rail', 60_000, { timeLimitS: 30 })
    assert.deepEqual(game.phases.slice(0, 3), ['warmup', 'countdown', 'live'])
    assert.ok(game.phases.includes('ended'))
    assert.ok(game.resets >= 1)
    assert.ok(game.kills > 0)
    assert.ok(game.weapons.has(lab.WeaponId.RAIL))
    assert.equal(game.weapons.size, 1)
})

test('offline arena rounds end, reset everyone and score a round', () => {
    const game = play('arena', 60_000)
    assert.ok(game.rounds >= 2)
    assert.ok(game.resets >= game.rounds)
    assert.ok(game.standings.some((entry) => entry.rounds > 0))
})

function play(mode: string, durationMs: number, limits?: Partial<Limits>) {
    const { Match } = lab
    const arena = lab.createArena({ mapText, seed: 3 })
    Match.init(arena.sim, mode, limits)
    arena.sim.takeReset()
    const bots = [1, 2, 3].map((seed) => new lab.Bot({ seed }))
    for (const [i, bot] of bots.entries())
        Match.register(bot.player, { name: `P${i + 1}`, local: i === 0 })
    Match.setReady(true)
    const players = bots.map((bot) => bot.player)
    const seen = {
        phases: [] as Phase[],
        resets: 0,
        kills: 0,
        weapons: new Set<number>(),
        rounds: 0,
    }
    for (let ms = 0; ms < durationMs; ms += TICK_MS) {
        for (const bot of bots) bot.update(players)
        arena.sim.step()
        lab.readEvents(arena.sim.rows, (event: SimEvent) => {
            if (event.type === 'weapon_fired') seen.weapons.add(event.weapon_id)
            if (event.type === 'damage' && event.killed) seen.kills++
        })
        Match.advance(TICK_MS)
        if (arena.sim.takeReset()) seen.resets++
        const { phase, round } = Match.state
        if (seen.phases.at(-1) !== phase) seen.phases.push(phase)
        seen.rounds = Math.max(seen.rounds, round)
    }
    const standings = Match.standings()
    for (const player of players) Match.unregister(player)
    return { ...seen, standings }
}
