import { wasmMemory } from '../wasm/client'
import { FORECAST_STRIDE, Physics } from './physics'
import { PROJECTILE_KINDS, PROJECTILE_STRIDE, type SimRows } from './simRows'
import type { ProjectileKind } from '../themes/types'
import type { SimEventOf } from '../net/protocol'

export type Projectile = ReturnType<typeof createProjectile>

const FIRST_LOCAL_ID = 1e9
const LANDED_LINGER_TICKS = 50

const state = {
    projectiles: [] as Projectile[],
    free: [] as Projectile[],
    nextLocalId: FIRST_LOCAL_ID,
    round: 0,
    landing: new Float32Array(FORECAST_STRIDE),
}

export const Projectiles = {
    create(
        type: ProjectileKind,
        x: number,
        y: number,
        velocityX: number,
        velocityY: number,
        ownerId: number,
        id = state.nextLocalId++,
    ) {
        const proj = state.free.pop() ?? createProjectile()
        proj.id = id
        proj.type = type
        proj.x = proj.prevX = x
        proj.y = proj.prevY = y
        proj.velocityX = velocityX
        proj.velocityY = velocityY
        proj.ownerId = ownerId
        proj.age = 0
        proj.active = true
        proj.landedTicks = 0
        state.projectiles.push(proj)
        return proj
    },

    spawnFromEvent(event: SimEventOf<'projectile_spawn'>) {
        const { id, kind, x, y, velocity_x, velocity_y, owner_id } = event
        this.remove(id)
        this.create(kind, x, y, velocity_x, velocity_y, owner_id, id)
    },

    // Moves shots made with create() and no id, which the simulation does not know about.
    stepLocal() {
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
            const proj = state.projectiles[i]
            if (proj.id < FIRST_LOCAL_ID) continue
            if (proj.active) stepProjectile(proj)
            else if (++proj.landedTicks > LANDED_LINGER_TICKS) removeAt(i)
        }
    },

    sync(rows: SimRows) {
        const count = rows.write_projectiles()
        const row = wasmMemory().f64
        const base = rows.projectiles_ptr() >> 3
        const round = ++state.round
        for (let i = 0; i < count; i++) readProjectile(row, base + i * PROJECTILE_STRIDE, round)
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
            const proj = state.projectiles[i]
            if (proj.round !== round && proj.id < FIRST_LOCAL_ID) removeAt(i)
        }
    },

    getAll: () => state.projectiles,

    // The removed projectile is reused by the next create().
    remove(id: number) {
        const index = indexOf(id)
        return index < 0 ? null : removeAt(index)
    },

    clear() {
        while (state.projectiles.length) removeAt(state.projectiles.length - 1)
    },
}

function createProjectile() {
    return {
        id: 0,
        type: PROJECTILE_KINDS[0],
        x: 0.5,
        y: 0.5,
        prevX: 0.5,
        prevY: 0.5,
        velocityX: 0.5,
        velocityY: 0.5,
        ownerId: 0,
        age: 0,
        active: true,
        landedTicks: 0,
        round: 0,
    }
}

function readProjectile(row: Float64Array, at: number, round: number) {
    const id = row[at] | 0
    const index = indexOf(id)
    const proj =
        index >= 0
            ? state.projectiles[index]
            : Projectiles.create(PROJECTILE_KINDS[row[at + 1]], 0, 0, 0, 0, row[at + 8] | 0, id)
    proj.x = row[at + 2]
    proj.y = row[at + 3]
    proj.prevX = row[at + 4]
    proj.prevY = row[at + 5]
    proj.velocityX = row[at + 6]
    proj.velocityY = row[at + 7]
    proj.age = row[at + 9] | 0
    proj.round = round
}

function stepProjectile(proj: Projectile) {
    const { landing } = state
    Physics.forecast(PROJECTILE_KINDS.indexOf(proj.type), proj, 1, landing)
    proj.prevX = proj.x
    proj.prevY = proj.y
    proj.x = landing[0]
    proj.y = landing[1]
    proj.velocityX = landing[3]
    proj.velocityY = landing[4]
    proj.age++
    proj.active = !landing[2]
}

function indexOf(id: number) {
    const { projectiles } = state
    for (let i = 0; i < projectiles.length; i++) if (projectiles[i].id === id) return i
    return -1
}

function removeAt(index: number) {
    const { projectiles, free } = state
    const proj = projectiles[index]
    for (let i = index + 1; i < projectiles.length; i++) projectiles[i - 1] = projectiles[i]
    projectiles.length--
    proj.active = false
    free.push(proj)
    return proj
}
