import { wasmMemory } from '../wasm/client'
import type { ProjectileKind } from '../themes/types'
import type { SimEvent } from '../net/protocol'

export interface SimRows {
    write_events(): number
    events_ptr(): number
    write_projectiles(): number
    projectiles_ptr(): number
    write_items(): number
    items_ptr(): number
}

export type EventReader = (event: SimEvent) => void

export const PROJECTILE_STRIDE = 10
export const PROJECTILE_KINDS: readonly ProjectileKind[] = Object.freeze([
    'rocket',
    'grenade',
    'plasma',
    'bfg',
])

const EVENT_STRIDE = 8

const weaponFired = { type: 'weapon_fired' as const, player_id: 0, weapon_id: 0 }
const projectileSpawn = {
    type: 'projectile_spawn' as const,
    id: 0,
    kind: PROJECTILE_KINDS[0],
    x: 0.5,
    y: 0.5,
    velocity_x: 0.5,
    velocity_y: 0.5,
    owner_id: 0,
}
const rail = beam('rail')
const shaft = beam('shaft')
const bulletImpact = { type: 'bullet_impact' as const, player_id: 0, x: 0.5, y: 0.5, radius: 0.5 }
const gauntlet = { type: 'gauntlet' as const, player_id: 0, x: 0.5, y: 0.5 }
const explosion = {
    type: 'explosion' as const,
    id: 0,
    x: 0.5,
    y: 0.5,
    kind: PROJECTILE_KINDS[0],
}
const damage = {
    type: 'damage' as const,
    attacker_id: 0,
    target_id: 0,
    amount: 0.5,
    killed: false,
}

// Every event of one type is the same object. A reader that needs a value later must copy it.
export function readEvents(rows: SimRows, read: EventReader) {
    const count = rows.write_events()
    if (!count) return
    const base = rows.events_ptr() >> 3
    for (let i = 0; i < count; i++) read(eventAt(wasmMemory().f64, base + i * EVENT_STRIDE))
}

// `| 0` keeps ids whole for V8. One object with a fractional `id` slows every object that starts with one.
function eventAt(row: Float64Array, at: number): SimEvent {
    switch (row[at]) {
        case 0:
            weaponFired.player_id = row[at + 1] | 0
            weaponFired.weapon_id = row[at + 2] | 0
            return weaponFired
        case 1:
            projectileSpawn.owner_id = row[at + 1] | 0
            projectileSpawn.id = row[at + 2] | 0
            projectileSpawn.kind = PROJECTILE_KINDS[row[at + 3]]
            projectileSpawn.x = row[at + 4]
            projectileSpawn.y = row[at + 5]
            projectileSpawn.velocity_x = row[at + 6]
            projectileSpawn.velocity_y = row[at + 7]
            return projectileSpawn
        case 2:
            return readBeam(rail, row, at)
        case 3:
            return readBeam(shaft, row, at)
        case 4:
            bulletImpact.player_id = row[at + 1] | 0
            bulletImpact.x = row[at + 2]
            bulletImpact.y = row[at + 3]
            bulletImpact.radius = row[at + 4]
            return bulletImpact
        case 5:
            gauntlet.player_id = row[at + 1] | 0
            gauntlet.x = row[at + 2]
            gauntlet.y = row[at + 3]
            return gauntlet
        case 6:
            explosion.id = row[at + 2] | 0
            explosion.kind = PROJECTILE_KINDS[row[at + 3]]
            explosion.x = row[at + 4]
            explosion.y = row[at + 5]
            return explosion
        default:
            damage.attacker_id = row[at + 1] | 0
            damage.target_id = row[at + 2] | 0
            damage.amount = row[at + 3]
            damage.killed = row[at + 4] !== 0
            return damage
    }
}

function readBeam(out: ReturnType<typeof beam>, row: Float64Array, at: number) {
    out.player_id = row[at + 1] | 0
    out.start_x = row[at + 2]
    out.start_y = row[at + 3]
    out.end_x = row[at + 4]
    out.end_y = row[at + 5]
    return out
}

function beam(type: 'rail' | 'shaft') {
    return { type, player_id: 0, start_x: 0.5, start_y: 0.5, end_x: 0.5, end_y: 0.5 }
}
