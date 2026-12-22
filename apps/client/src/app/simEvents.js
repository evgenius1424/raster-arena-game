import { Sound } from '../audio/sound'
import { WeaponId } from '../core/weaponId'
import { itemPosition } from '../game/items'
import { Map } from '../game/map'
import { Match } from '../game/match'
import { Physics, PhysicsConstants } from '../game/physics'
import { Projectiles } from '../game/projectiles'
import { Render } from '../render'
import { noteHit } from '../render/motion'

const GAUNTLET_SPARK_OFFSET = PhysicsConstants.GAUNTLET_RANGE
const IMPACTS_PER_SHOT = {
    [WeaponId.MACHINE]: 1,
    [WeaponId.SHOTGUN]: PhysicsConstants.SHOTGUN_PELLETS,
}

export function createSimEvents({ getPlayers, localPlayer, onDamage = () => {} }) {
    let seenItems = false

    return { apply, watchItems, forgetItems }

    function apply(events) {
        const bulletShooters = []
        const meleeAttackers = []
        const meleeHits = new Set()
        const removed = new globalThis.Map()

        events.forEach((event, i) => {
            switch (event.type) {
                case 'weapon_fired': {
                    const player = playerById(event.player_id)
                    if (player) Sound.fire(player, event.weapon_id)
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
                case 'shaft':
                    Render.addShaftShot(beam(event))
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

    function watchItems(update) {
        const before = Map.getItems().map((item) => item.active)
        update()
        if (seenItems) announceItemChanges(before)
        seenItems = true
    }

    function forgetItems() {
        seenItems = false
    }

    function applyDamage(event, meleeHits) {
        const target = playerById(event.target_id)
        if (!target) return
        const attacker = playerById(event.attacker_id)
        if (attacker === localPlayer && target !== localPlayer) Sound.hit(event.amount)
        if (attacker && attacker !== target && meleeHits.has(event.attacker_id)) {
            Sound.meleeHit(attacker)
        }
        noteHit(target, attacker)
        onDamage(target, attacker, event)
        if (event.killed) {
            Match.announceKill(target.id, event.attacker_id, attacker?.currentWeapon ?? null)
            Sound.death(target, event.amount)
        } else {
            Sound.pain(target, event.amount)
        }
    }

    function playerById(id) {
        return getPlayers().find((player) => player.id === id) ?? null
    }

    function announceItemChanges(before) {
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

function addBulletImpact(event, shooter, next) {
    Render.addBulletImpact(event.x, event.y, {
        radius: event.radius,
        dx: shooter ? event.x - shooter.x : undefined,
        dy: shooter ? event.y - shooter.y : undefined,
    })
    if (next?.type !== 'damage') Sound.impact(event.x, event.y)
}

function addGauntletSpark(event, attacker) {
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

function beam({ start_x, start_y, end_x, end_y }) {
    return { startX: start_x, startY: start_y, trace: { x: end_x, y: end_y } }
}

function spot({ x, y }) {
    return `${x},${y}`
}
