import type { Bot } from '../src/bot/bot'

type Lab = Awaited<ReturnType<typeof import('./load').loadArena>>

interface Stay {
    left: number
    right: number
    top: number
    bottom: number
    ticks: number
}

export type LastTwo = ReturnType<typeof playLastTwo>

export const TICKS_PER_SECOND = 50

const SMALL_AREA = 100
const LONG_STAY_TICKS = 5 * TICKS_PER_SECOND

// An arena round of three bots, watched from the first death, as a player who died early sees it.
export function playLastTwo(lab: Lab, mapText: string, seed: number, level: string) {
    const arena = lab.createArena({ mapText, seed })
    const { sim } = arena
    sim.setRecipe('arena', 0, 0)
    const bots = [0, 1, 2].map(() => arena.addBot({ level }))
    for (const { id } of arena.players) sim.setReady(id, true)
    const playing = () => sim.matchState().phase === 'live'
    while (!playing()) sim.step()
    arena.step()
    for (const bot of bots) bot.reset()
    while (!arena.kills.length) arena.step()

    const start = arena.tick
    const stays = bots.map(newStay)
    const round = {
        ticks: 0,
        quiet: 0,
        longestStay: 0,
        alive: 0,
        stuck: 0,
        reasons: [] as string[],
    }
    while (playing()) {
        arena.step()
        round.ticks = arena.tick - start
        const lastHit = Math.max(start, arena.damage.at(-1)?.tick ?? 0)
        round.quiet = Math.max(round.quiet, arena.tick - lastHit)
        for (const [i, bot] of bots.entries()) {
            if (bot.player.dead) continue
            const ticks = extend(stays[i], bot)
            round.alive++
            round.longestStay = Math.max(round.longestStay, ticks)
            if (ticks < LONG_STAY_TICKS) continue
            round.stuck++
            round.reasons.push(reasonOf(bot))
        }
    }
    return round
}

function extend(stay: Stay, { player: { x, y } }: Bot) {
    stay.left = Math.min(stay.left, x)
    stay.right = Math.max(stay.right, x)
    stay.top = Math.min(stay.top, y)
    stay.bottom = Math.max(stay.bottom, y)
    stay.ticks++
    if (stay.right - stay.left > SMALL_AREA || stay.bottom - stay.top > SMALL_AREA) {
        Object.assign(stay, { left: x, right: x, top: y, bottom: y, ticks: 0 })
    }
    return stay.ticks
}

function reasonOf(bot: Bot) {
    if (bot.hold?.settled) return 'hold'
    return bot.fighting ? 'fight' : bot.mode
}

function newStay(): Stay {
    return { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity, ticks: 0 }
}
