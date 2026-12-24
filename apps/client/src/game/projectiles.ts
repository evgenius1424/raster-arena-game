import { Physics } from './physics'
import type { ProjectileKind } from '../themes/types'
import type { SimEventOf } from '../net/protocol'

export type Projectile = ReturnType<typeof createProjectile>

const PROJECTILE_KINDS: readonly ProjectileKind[] = Object.freeze([
    'rocket',
    'grenade',
    'plasma',
    'bfg',
])
const FIRST_LOCAL_ID = 1e9
const LANDED_LINGER_TICKS = 50
const SYNC_STRIDE = 10

const state = {
    projectiles: [] as Projectile[],
    nextLocalId: FIRST_LOCAL_ID,
    scratch: new Float32Array(12),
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
        const proj = createProjectile(id, type, x, y, velocityX, velocityY, ownerId)
        state.projectiles.push(proj)
        return proj
    },

    spawnFromEvent({
        id,
        kind,
        x,
        y,
        velocity_x,
        velocity_y,
        owner_id,
    }: SimEventOf<'projectile_spawn'>) {
        this.remove(id)
        this.create(kind, x, y, velocity_x, velocity_y, owner_id, id)
    },

    update(steps = 1) {
        if (!Physics.hasMap()) return
        for (let step = 0; step < steps; step++) {
            for (let i = state.projectiles.length - 1; i >= 0; i--) {
                const proj = state.projectiles[i]
                if (proj.active) stepProjectile(proj)
                else if (++proj.landedTicks > LANDED_LINGER_TICKS) removeAt(i)
            }
        }
    },

    sync(flying: Float64Array) {
        const kept = new Set<number>()
        for (let i = 0; i < flying.length; i += SYNC_STRIDE) {
            const [id, kind, x, y, prevX, prevY, velocityX, velocityY, ownerId, age] =
                flying.subarray(i, i + SYNC_STRIDE)
            const proj =
                state.projectiles.find((known) => known.id === id) ??
                this.create(PROJECTILE_KINDS[kind], x, y, velocityX, velocityY, ownerId, id)
            Object.assign(proj, { x, y, prevX, prevY, velocityX, velocityY, age })
            kept.add(id)
        }
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
            if (!kept.has(state.projectiles[i].id)) removeAt(i)
        }
    },

    getAll: () => state.projectiles,

    remove(id: number) {
        const index = state.projectiles.findIndex((proj) => proj.id === id)
        return index < 0 ? null : removeAt(index)
    },

    clear() {
        while (state.projectiles.length) removeAt(state.projectiles.length - 1)
    },
}

function createProjectile(
    id: number,
    type: ProjectileKind,
    x: number,
    y: number,
    velocityX: number,
    velocityY: number,
    ownerId: number,
) {
    return {
        id,
        type,
        x,
        y,
        prevX: x,
        prevY: y,
        velocityX,
        velocityY,
        ownerId,
        age: 0,
        active: true,
        landedTicks: 0,
        wasm: Physics.createWasmProjectile(
            BigInt(id),
            Math.max(0, PROJECTILE_KINDS.indexOf(type)),
            x,
            y,
            velocityX,
            velocityY,
            BigInt(ownerId),
        ),
    }
}

function stepProjectile(proj: Projectile) {
    const landed = Physics.stepWasmProjectile(proj.wasm)
    proj.wasm.export_to_host(state.scratch)
    proj.x = state.scratch[1]
    proj.y = state.scratch[2]
    proj.prevX = state.scratch[3]
    proj.prevY = state.scratch[4]
    proj.velocityX = state.scratch[5]
    proj.velocityY = state.scratch[6]
    proj.age = state.scratch[7] | 0
    proj.active = !landed && state.scratch[8] > 0.5
}

function removeAt(index: number) {
    const proj = state.projectiles.splice(index, 1)[0]!
    proj.wasm.free()
    proj.active = false
    return proj
}
