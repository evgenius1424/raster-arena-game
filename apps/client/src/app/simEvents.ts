import { Sound } from '../audio/sound'
import { WeaponId } from '../core/weaponId'
import { itemPosition } from '../game/items'
import { Map } from '../game/map'
import { Match } from '../game/match'
import { Physics, PhysicsConstants } from '../game/physics'
import type { Player } from '../game/player'
import { Projectiles, type Projectile } from '../game/projectiles'
import { Render } from '../render'
import type { SimEvent, SimEventOf } from '../net/protocol'
import type { RailShot } from '../render/effects'
import { noteHit } from '../render/motion'
import type { Point } from '../themes/types'

const GAUNTLET_SPARK_OFFSET = PhysicsConstants.GAUNTLET_RANGE
const IMPACTS_PER_SHOT: Record<number, number> = {
    [WeaponId.MACHINE]: 1,
    [WeaponId.SHOTGUN]: PhysicsConstants.SHOTGUN_PELLETS,
}

interface SimEventOptions {
    getPlayers(): Player[]
    localPlayer: Player
    onDamage?(victim: Player, attacker: Player | null): void
}

export type SimEvents = ReturnType<typeof createSimEvents>

export function createSimEvents({ getPlayers, localPlayer, onDamage = () => {} }: SimEventOptions) {
    let seenItems = false

    return { apply, watchItems, forgetItems }

    function apply(events: SimEvent[]) {
        const bulletShooters: (Player | null)[] = []
        const meleeAttackers: (Player | null)[] = []
        const meleeHits = new Set<number>()
        const removed = new globalThis.Map<string, Projectile | null | undefined>()

        events.forEach((event, i) => {
            switch (event.type) {
                case 'weapon_fired': {
                    const player = playerById(event.player_id)
                    if (player) Sound.fire(player, event.weapon_id)
                    if (player && event.weapon_id === WeaponId.SHAFT) Render.holdBeam(player)
                    for (let n = IMPACTS_PER_SHOT[event.weapon_id] ?? 0; n > 0; n--)
                        bulletShooters.push(player)
                    if (event.weapon_id === WeaponId.GAUNTLET) {
                        meleeAttackers.push(player)
                        meleeHits.add(event.player_id)
                    }
                    break
                }
                case 'projectile_spawn':
                    Projectiles.spawnFromEvent(event)
                    break
                case 'projectile_remove':
                    removed.set(spot(event), Projectiles.remove(event.id))
                    break
                case 'explosion':
                    Render.addExplosion(event.x, event.y, event.kind, removed.get(spot(event)))
                    Sound.explode(event.kind, event.x, event.y)
                    break
                case 'rail':
                    Render.addRailShot(beam(event))
                    break
                case 'bullet_impact':
                    addBulletImpact(event, bulletShooters.shift(), events[i + 1])
                    break
                case 'gauntlet':
                    addGauntletSpark(event, meleeAttackers.shift())
                    break
                case 'damage':
                    applyDamage(event, meleeHits)
                    break
            }
        })
    }

    function watchItems(update: () => void) {
        const before = Map.getItems().map((item) => item.active)
        update()
        if (seenItems) announceItemChanges(before)
        seenItems = true
    }

    function forgetItems() {
        seenItems = false
    }

    function applyDamage(event: SimEventOf<'damage'>, meleeHits: Set<number>) {
        const target = playerById(event.target_id)
        if (!target) return
        const attacker = playerById(event.attacker_id)
        if (attacker === localPlayer && target !== localPlayer) Sound.hit(event.amount)
        if (attacker && attacker !== target && meleeHits.has(event.attacker_id)) {
            Sound.meleeHit(attacker)
        }
        noteHit(target, attacker)
        onDamage(target, attacker)
        if (event.killed) {
            Match.announceKill(target.id, event.attacker_id, attacker?.currentWeapon ?? null)
            Sound.death(target, event.amount)
        } else {
            Sound.pain(target, event.amount)
        }
    }

    function playerById(id: number) {
        return getPlayers().find((player) => player.id === id) ?? null
    }

    function announceItemChanges(before: boolean[]) {
        Map.getItems().forEach((item, i) => {
            if (before[i] === item.active) return
            const at = itemPosition(item)
            if (item.active) {
                Sound.itemRespawn(item.type, at)
                return
            }
            const near =
                Math.hypot(localPlayer.x - at.x, localPlayer.y - at.y) <=
                PhysicsConstants.PICKUP_RADIUS * 1.5
            Sound.pickup(item.type, at, near ? localPlayer : null)
        })
    }
}

function addBulletImpact(
    event: SimEventOf<'bullet_impact'>,
    shooter: Player | null | undefined,
    next?: SimEvent,
) {
    Render.addBulletImpact(event.x, event.y, {
        radius: event.radius,
        dx: shooter ? event.x - shooter.x : undefined,
        dy: shooter ? event.y - shooter.y : undefined,
    })
    if (next?.type !== 'damage') Sound.impact(event.x, event.y)
}

function addGauntletSpark(event: SimEventOf<'gauntlet'>, attacker?: Player | null) {
    if (!attacker || attacker.dead) {
        Render.addGauntletSpark(event.x, event.y)
        return
    }
    const origin = Physics.fireOrigin(attacker)
    Render.addGauntletSpark(
        origin.x + Math.cos(attacker.aimAngle) * GAUNTLET_SPARK_OFFSET,
        origin.y + Math.sin(attacker.aimAngle) * GAUNTLET_SPARK_OFFSET,
        { followPlayer: attacker, weaponTipOffset: GAUNTLET_SPARK_OFFSET },
    )
}

function beam({ start_x, start_y, end_x, end_y }: SimEventOf<'rail' | 'shaft'>): RailShot {
    return { startX: start_x, startY: start_y, trace: { x: end_x, y: end_y } }
}

function spot({ x, y }: Point) {
    return `${x},${y}`
}
