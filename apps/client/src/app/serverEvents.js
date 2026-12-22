import { Sound } from '../audio/sound'
import { WeaponId } from '../core/weaponId'
import { Map } from '../game/map'
import { Match } from '../game/match'
import { Physics, PhysicsConstants } from '../game/physics'
import { Projectiles } from '../game/projectiles'
import { World } from '../game/world'
import { Render } from '../render'

const GAUNTLET_SPARK_OFFSET = PhysicsConstants.GAUNTLET_RANGE

export function createServerEvents({ network, localPlayer }) {
    let seenItemStates = false

    function applyItems(items) {
        const before = seenItemStates ? Map.getItems().map((item) => item.active) : null
        Map.setItemStates(items)
        announceItemChanges(before)
        seenItemStates = true
    }

    function apply(events) {
        const pendingGauntletAttackers = []

        for (const event of events) {
            if (!event?.type) continue
            switch (event.type) {
                case 'weapon_fired':
                    Sound.fire(getPlayerById(event.player_id), event.weapon_id)
                    if (event.weapon_id === WeaponId.GAUNTLET) {
                        pendingGauntletAttackers.push(event.player_id)
                    }
                    break
                case 'projectile_spawn':
                    Projectiles.spawnFromServer(event)
                    break
                case 'rail':
                    Render.addRailShot({
                        startX: event.start_x,
                        startY: event.start_y,
                        trace: { x: event.end_x, y: event.end_y },
                    })
                    break
                case 'shaft':
                    Render.addShaftShot({
                        startX: event.start_x,
                        startY: event.start_y,
                        trace: { x: event.end_x, y: event.end_y },
                    })
                    break
                case 'bullet_impact':
                    Render.addBulletImpact(event.x, event.y, { radius: event.radius ?? 2.5 })
                    Sound.impact(event.x, event.y)
                    break
                case 'gauntlet':
                    {
                        const attackerId = pendingGauntletAttackers.shift()
                        const attacker = getPlayerById(attackerId)
                        if (attacker && !attacker.dead) {
                            const { x, y } = getWeaponTip(attacker, GAUNTLET_SPARK_OFFSET)
                            Render.addGauntletSpark(x, y, {
                                followPlayer: attacker,
                                weaponTipOffset: GAUNTLET_SPARK_OFFSET,
                            })
                        } else {
                            Render.addGauntletSpark(event.x, event.y)
                        }
                    }
                    break
                case 'projectile_remove':
                    Projectiles.removeById(event.id, event.x, event.y, event.kind, {
                        emitEffects: false,
                    })
                    break
                case 'explosion':
                    Render.addExplosion(event.x, event.y, event.kind)
                    Sound.explode(event.kind, event.x, event.y)
                    break
                case 'damage':
                    handleDamageEvent(event)
                    break
                default:
                    break
            }
        }
    }

    function handleDamageEvent(event) {
        const targetId = event?.target_id
        if (!targetId) return

        const target = getPlayerById(targetId)

        if (!target) return

        const byLocal = event.attacker_id === localPlayer.id && target !== localPlayer
        if (byLocal) Sound.hit(event.amount)
        if (event.killed) {
            Match.remoteKill(targetId, event.attacker_id)
            Sound.death(target, event.amount)
        } else {
            Sound.pain(target, event.amount)
        }
    }

    function getPlayerById(playerId) {
        if (!playerId) return null
        if (playerId === localPlayer.id) return localPlayer
        return network.getRemotePlayers().find((p) => p.id === playerId) ?? null
    }

    function announceItemChanges(before) {
        if (!before) return
        Map.getItems().forEach((item, i) => {
            if (before[i] === item.active) return
            const at = World.itemPosition(item)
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

    return { apply, applyItems }
}

function getWeaponTip(player, offset) {
    const origin = Physics.fireOrigin(player)
    const x = origin.x + Math.cos(player.aimAngle) * offset
    const y = origin.y + Math.sin(player.aimAngle) * offset
    return { x, y }
}
