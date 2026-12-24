import type { KillEvent } from './match'

export type Moment = { title: string; detail: string }
export type MomentKill = Pick<KillEvent, 'victimId' | 'attackerId' | 'victim' | 'attackerHealth'>

export const CHAIN_MS = 3000
export const RUN_WORTH_ENDING = 3
export const DEATHS_FOR_PAYBACK = 2
export const CLOSE_CALL_HEALTH = 15

const CHAIN_NAMES = ['Double frag', 'Triple frag', 'Quad frag']
const RUN_MILESTONES = new Set([5, 10, 15, 20])

export function createMoments() {
    const runs = new Map<number, number>()
    const owed = new Map<number, number>()
    let chain = 0
    let lastFragAt = -Infinity
    let best = 0

    return { note, clear, bestRun: () => best }

    function note(kill: MomentKill, localId: number | null, now: number): Moment | null {
        const { attackerId, victimId } = kill
        const endedRun = runs.get(victimId) ?? 0
        runs.set(victimId, 0)
        if (attackerId !== null) runs.set(attackerId, (runs.get(attackerId) ?? 0) + 1)
        if (victimId === localId) {
            chain = 0
            if (attackerId !== null) owed.set(attackerId, (owed.get(attackerId) ?? 0) + 1)
            return null
        }
        if (attackerId === null || attackerId !== localId) return null

        chain = now - lastFragAt <= CHAIN_MS ? chain + 1 : 1
        lastFragAt = now
        const run = runs.get(attackerId)!
        best = Math.max(best, run)
        const payback = (owed.get(victimId) ?? 0) >= DEATHS_FOR_PAYBACK
        owed.delete(victimId)
        return { title: nameOf(kill, endedRun, run, payback), detail: kill.victim }
    }

    function nameOf(kill: MomentKill, endedRun: number, run: number, payback: boolean) {
        if (chain > 1) return CHAIN_NAMES[Math.min(chain - 2, CHAIN_NAMES.length - 1)]!
        if (RUN_MILESTONES.has(run)) return `${run} in one life`
        if (endedRun >= RUN_WORTH_ENDING) return `Ended a run of ${endedRun}`
        if (kill.attackerHealth > 0 && kill.attackerHealth <= CLOSE_CALL_HEALTH)
            return `Won with ${kill.attackerHealth} health`
        if (payback) return 'Payback'
        return ''
    }

    function clear() {
        runs.clear()
        chain = best = 0
        lastFragAt = -Infinity
        owed.clear()
    }
}
