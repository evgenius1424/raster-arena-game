import { readFileSync } from 'node:fs'
import { loadArena } from './load.ts'
import { answerJob, inParallel, isWorker } from './parallel.ts'
import type { Bot } from '../src/bot/bot'

const [ticks = '6000', seeds = '4', maps = 'crucible,spire,bornagain', count = '3'] =
    process.argv.slice(2)
const HIDDEN_TICKS = 50
const SOON_TICKS = 100
const HURRIED_TURN_TICKS = 25
const lab = await loadArena()

if (isWorker) await answerJob(habitsOf)
else {
    const levels = lab.LEVELS.map(({ id }) => id)
    const habits = await inParallel<string, ReturnType<typeof habitsOf>>(import.meta.url, levels)
    console.table(levels.map((level, i) => ({ level, ...habits[i] })))
}

interface Habits {
    alive: number
    fought: number
    switches: number
    hurriedSwitches: number
    turns: number
    hurriedTurns: number
    goals: number
    targets: number
    dodges: number
    frags: number
    suicides: number
    holding: number
    throws: number
    firstShots: number[]
}

interface Watch {
    weapon: number
    switchedAt: number
    facingLeft: boolean
    turnedAt: number
    goal: number
    target: number | null
    dodging: boolean
    grenades: number
    seenAt: number
    hiddenSince: number
    waiting: boolean
}

function habitsOf(level: string) {
    const total: Habits = {
        alive: 0,
        fought: 0,
        switches: 0,
        hurriedSwitches: 0,
        turns: 0,
        hurriedTurns: 0,
        goals: 0,
        targets: 0,
        dodges: 0,
        frags: 0,
        suicides: 0,
        holding: 0,
        throws: 0,
        firstShots: [],
    }
    for (const map of maps.split(',')) {
        const mapText = readFileSync(new URL(`../public/maps/${map}.txt`, import.meta.url), 'utf8')
        for (let seed = 1; seed <= Number(seeds); seed++) playMatch(mapText, seed, level, total)
    }
    const minutes = total.alive / 3000
    const shots = total.firstShots.sort((a, b) => a - b)
    const perMinute = (n: number) => +(n / minutes).toFixed(1)
    return {
        switchesPerMin: perMinute(total.switches),
        switchedAgainIn2s: `${Math.round((100 * total.hurriedSwitches) / (total.switches || 1))}%`,
        turnsPerMin: perMinute(total.turns),
        turnedBackInHalfS: `${Math.round((100 * total.hurriedTurns) / (total.turns || 1))}%`,
        goalsPerMin: perMinute(total.goals),
        targetsPerMin: perMinute(total.targets),
        dodgesPerMin: perMinute(total.dodges),
        fragsPerMin: perMinute(total.frags),
        suicidesPerMin: perMinute(total.suicides),
        throwsPerMin: perMinute(total.throws),
        holding: `${Math.round((100 * total.holding) / total.alive)}%`,
        firstShotMs: `${shotTime(shots, 0.1)} / ${shotTime(shots, 0.5)}`,
        fighting: `${Math.round((100 * total.fought) / total.alive)}%`,
    }
}

function playMatch(mapText: string, seed: number, level: string, total: Habits) {
    const arena = lab.createArena({ mapText, seed })
    arena.sim.setRecipe('ffa', 0, 0)
    arena.sim.sync()
    const watches = Array.from({ length: Number(count) }, () => {
        arena.addBot({ level })
        return newWatch()
    })
    for (let tick = 0; tick < Number(ticks); tick++) {
        arena.step()
        for (const [i, bot] of arena.bots.entries()) {
            if (bot.player.dead) watches[i] = newWatch()
            else observe(bot, watches[i], tick, arena.players, total)
        }
    }
    const ids = new Set(arena.players.map((player) => player.id))
    for (const { attacker, victim } of arena.kills) {
        if (attacker === victim || !ids.has(attacker)) total.suicides++
        else total.frags++
    }
}

function observe(bot: Bot, watch: Watch, tick: number, players: Bot['player'][], total: Habits) {
    const { player } = bot
    const target = bot.targetId
    const known = watch.weapon >= 0
    total.alive++
    if (bot.fighting) total.fought++
    if (bot.hold?.settled) total.holding++
    const grenades = player.ammo[lab.WeaponId.GRENADE]
    if (grenades < watch.grenades) total.throws++
    watch.grenades = grenades
    if (known) {
        if (player.currentWeapon !== watch.weapon) {
            total.switches++
            if (tick - watch.switchedAt < SOON_TICKS) total.hurriedSwitches++
            watch.switchedAt = tick
        }
        if (player.facingLeft !== watch.facingLeft) {
            total.turns++
            if (tick - watch.turnedAt < HURRIED_TURN_TICKS) total.hurriedTurns++
            watch.turnedAt = tick
        }
        if (bot.goal !== watch.goal) total.goals++
        if (target !== null && watch.target !== null && target !== watch.target) total.targets++
        if (bot.evasion && !watch.dodging) total.dodges++
    }
    const visible = players.some((other) => other !== player && !other.dead && bot.canSee(other))
    if (!visible) {
        if (watch.seenAt >= 0) watch.hiddenSince = tick
        watch.seenAt = -1
        watch.waiting = false
    } else if (watch.seenAt < 0) {
        watch.seenAt = tick
        watch.waiting = tick - watch.hiddenSince >= HIDDEN_TICKS
    }
    if (watch.waiting && player.input.fire) {
        total.firstShots.push(tick - watch.seenAt)
        watch.waiting = false
    }
    watch.weapon = player.currentWeapon
    watch.facingLeft = player.facingLeft
    watch.goal = bot.goal
    watch.target = target
    watch.dodging = !!bot.evasion
}

function newWatch(): Watch {
    return {
        weapon: -1,
        switchedAt: -Infinity,
        facingLeft: false,
        turnedAt: -Infinity,
        goal: -1,
        target: null,
        dodging: false,
        grenades: 0,
        seenAt: -1,
        hiddenSince: Infinity,
        waiting: false,
    }
}

function shotTime(sorted: number[], share: number) {
    return sorted.length ? sorted[Math.floor(share * (sorted.length - 1))] * 20 : '-'
}
