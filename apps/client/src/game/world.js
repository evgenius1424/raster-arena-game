import { Sound, WeaponId } from '../core/helpers'
import { Render } from '../render'
import { Match } from './match'
import { Map } from './map'
import { Physics, PhysicsConstants } from './physics'
import { Projectiles } from './projectiles'
import { getPlayerHitbox, segmentAabbT } from './collision'
import { applyMovementInput, applyWeaponInput } from './input'

export const ITEM_DEFS = {
    health5: { kind: 'health', amount: 5, max: PhysicsConstants.MAX_HEALTH, respawn: 300 },
    health25: { kind: 'health', amount: 25, max: PhysicsConstants.MAX_HEALTH, respawn: 300 },
    health50: { kind: 'health', amount: 50, max: PhysicsConstants.MAX_HEALTH, respawn: 600 },
    health100: { kind: 'health', amount: 100, max: PhysicsConstants.MEGA_HEALTH, respawn: 900 },
    armor50: { kind: 'armor', amount: 50, respawn: 600 },
    armor100: { kind: 'armor', amount: 100, respawn: 900 },
    quad: { kind: 'quad', respawn: 1200 },
    weapon_machine: weaponItem(WeaponId.MACHINE),
    weapon_shotgun: weaponItem(WeaponId.SHOTGUN),
    weapon_grenade: weaponItem(WeaponId.GRENADE),
    weapon_rocket: weaponItem(WeaponId.ROCKET),
    weapon_rail: weaponItem(WeaponId.RAIL),
    weapon_plasma: weaponItem(WeaponId.PLASMA),
    weapon_shaft: weaponItem(WeaponId.SHAFT),
    weapon_bfg: weaponItem(WeaponId.BFG),
}

const PROJECTILE_KIND = Object.freeze({ rocket: 0, grenade: 1, plasma: 2, bfg: 3 })
const WEAPON_OF_PROJECTILE = {
    rocket: WeaponId.ROCKET,
    grenade: WeaponId.GRENADE,
    plasma: WeaponId.PLASMA,
    bfg: WeaponId.BFG,
}
const GAUNTLET_SPARK_OFFSET = PhysicsConstants.GAUNTLET_RANGE

const hooks = {
    getPlayers: () => [],
    onDamage: () => {},
    onPickup: () => {},
    localPlayer: null,
}

export const World = {
    configure(options) {
        Object.assign(hooks, options)
        Projectiles.onExplosion(handleExplosion)
    },

    applyInput(player) {
        const input = player.input
        applyMovementInput(player, input)
        input.pitchDelta = 0
        if (input.weaponSwitch >= 0 || input.weaponScroll) {
            applyWeaponInput(player, input.weaponSwitch, input.weaponScroll)
            input.weaponSwitch = -1
            input.weaponScroll = 0
        }
    },

    fire(player) {
        if (player.dead) return null
        const couldFire = player.canFire()
        const result = player.fire()
        if (!couldFire && player.ammo[player.currentWeapon] === 0 && player === hooks.localPlayer) {
            Sound.dryFire(player)
        }
        if (result) {
            Match.recordShot(player.id)
            Sound.fire(player, player.currentWeapon)
            processFireResult(player, result, otherPlayers(player))
        }
        return result
    },

    stepProjectiles() {
        Projectiles.update(1)
        for (const player of hooks.getPlayers()) processProjectileHits(player)
    },

    stepItems() {
        const players = hooks.getPlayers()
        const pickups = Match.rules.pickups
        for (const item of Map.getItems()) {
            if (!pickups) {
                item.active = false
                item.respawnTimer = Math.max(item.respawnTimer, 1)
                continue
            }
            if (!item.active) {
                if (--item.respawnTimer <= 0) {
                    item.active = true
                    Sound.itemRespawn(item.type, itemPosition(item))
                }
                continue
            }
            for (const player of players) {
                if (player.dead || !isPlayerNearItem(player, item)) continue
                const def = ITEM_DEFS[item.type]
                if (def?.kind === 'weapon' && player.weapons[def.weaponId]) {
                    const ammo = player.ammo[def.weaponId]
                    if (ammo === -1 || ammo >= PhysicsConstants.MAX_AMMO[def.weaponId]) continue
                }
                applyItemEffect(player, item)
                item.active = false
                item.respawnTimer = ITEM_DEFS[item.type]?.respawn ?? 300
                hooks.onPickup(player, item)
                break
            }
        }
    },

    applyDamage,
    itemPosition,
}

export function itemPosition(item) {
    return {
        x: item.col * PhysicsConstants.TILE_W + PhysicsConstants.TILE_W / 2,
        y: item.row * PhysicsConstants.TILE_H + PhysicsConstants.TILE_H / 2,
    }
}

function otherPlayers(player) {
    return hooks.getPlayers().filter((p) => p !== player)
}

function handleExplosion(x, y, type, proj) {
    const projectileKind = PROJECTILE_KIND[type]
    if (projectileKind == null) return

    const players = hooks.getPlayers()
    const ownerId = proj?.ownerId ?? -1
    const attacker = players.find((player) => player.id === ownerId) ?? null
    const pushScale = attacker?.quadDamage ? PhysicsConstants.QUAD_MULTIPLIER : 1
    const baseDamage = Physics.getExplosionBaseDamage(projectileKind)

    for (const player of players) {
        if (player.dead) continue
        const falloff = Physics.applyExplosionKnockback(
            player,
            x,
            y,
            projectileKind,
            ownerId,
            pushScale,
        )
        if (falloff < 0) continue
        const damage = baseDamage * falloff
        if (damage > 0) applyDamage(player, damage, attacker)
    }
}

function processFireResult(player, result, targets) {
    if (result.type === 'rail') {
        applyHitscanShot(player, result, targets, 'rail')
    } else if (result.type === 'shaft') {
        applyHitscanShot(player, result, targets, 'shaft')
    } else if (result.type === 'hitscan') {
        applyHitscanShot(player, result, targets, 'bullet', 2.5)
    } else if (result.type === 'shotgun') {
        for (const pellet of result.pellets) {
            const shot = {
                startX: result.startX,
                startY: result.startY,
                trace: pellet.trace,
                weaponId: WeaponId.SHOTGUN,
                damage: pellet.damage,
            }
            applyHitscanShot(player, shot, targets, 'bullet', 2)
        }
    } else if (result.type === 'gauntlet') {
        const { x, y } = weaponTip(player, GAUNTLET_SPARK_OFFSET)
        Render.addGauntletSpark(x, y, {
            followPlayer: player,
            weaponTipOffset: GAUNTLET_SPARK_OFFSET,
        })
        applyMeleeDamage(player, result, targets)
    }
}

function processProjectileHits(player) {
    if (player.dead) return
    for (const proj of Projectiles.getAll()) {
        if (!proj.active || !Projectiles.checkPlayerCollision(player, proj)) continue

        if (proj.type === 'plasma') {
            const attacker = hooks.getPlayers().find((entry) => entry.id === proj.ownerId) ?? null
            const multiplier = attacker?.quadDamage ? PhysicsConstants.QUAD_MULTIPLIER : 1
            const baseDamage = PhysicsConstants.getDamage(WEAPON_OF_PROJECTILE[proj.type])
            if (baseDamage > 0) applyDamage(player, baseDamage * multiplier, attacker)
        }

        Projectiles.explode(proj)
    }
}

function isPlayerNearItem(player, item) {
    const { x, y } = itemPosition(item)
    return Math.hypot(player.x - x, player.y - y) <= PhysicsConstants.PICKUP_RADIUS
}

function applyItemEffect(player, item) {
    const def = ITEM_DEFS[item.type]
    if (!def) return

    switch (def.kind) {
        case 'health':
            player.giveHealth(def.amount, def.max)
            break
        case 'armor':
            player.giveArmor(def.amount)
            break
        case 'quad':
            player.quadDamage = true
            player.quadTimer = PhysicsConstants.QUAD_DURATION
            break
        case 'weapon':
            player.giveWeapon(def.weaponId, PhysicsConstants.PICKUP_AMMO[def.weaponId] ?? 0)
            break
    }
    Sound.pickup(item.type, itemPosition(item), player)
}

function applyHitscanShot(attacker, shot, targets, effect, radius = 2.5) {
    const impact = resolveHitscanImpact(attacker, shot, targets)
    if (!impact) return

    const trace = { x: impact.x, y: impact.y }
    if (effect === 'rail') {
        Render.addRailShot({ startX: shot.startX, startY: shot.startY, trace })
    } else if (effect === 'shaft') {
        Render.addShaftShot({ startX: shot.startX, startY: shot.startY, trace })
    } else {
        Render.addBulletImpact(impact.x, impact.y, {
            radius,
            dx: impact.x - shot.startX,
            dy: impact.y - shot.startY,
        })
        if (!impact.target) Sound.impact(impact.x, impact.y)
    }

    if (!impact.target) return
    const multiplier = attacker.quadDamage ? PhysicsConstants.QUAD_MULTIPLIER : 1
    applyDamage(impact.target, computeShotDamage(shot, impact) * multiplier, attacker)
}

function computeShotDamage(shot, impact) {
    if (shot.weaponId !== WeaponId.SHOTGUN) return shot.damage
    const dist = Math.hypot(impact.x - shot.startX, impact.y - shot.startY)
    const bonus = Math.min(
        Math.trunc(PhysicsConstants.SHOTGUN_BONUS_BASE / Math.max(1, dist)),
        PhysicsConstants.SHOTGUN_BONUS_MAX,
    )
    return shot.damage + bonus
}

function applyMeleeDamage(attacker, hit, targets) {
    const target = findMeleeTarget(attacker, hit, targets)
    if (!target) return
    const multiplier = attacker.quadDamage ? PhysicsConstants.QUAD_MULTIPLIER : 1
    applyDamage(target, hit.damage * multiplier, attacker)
    Sound.meleeHit(attacker)
}

function applyDamage(victim, damage, attacker = null) {
    if (!victim || !Number.isFinite(damage) || damage <= 0) return
    victim.takeDamage(damage, attacker?.id ?? victim.id)
    if (attacker && attacker === hooks.localPlayer && victim !== attacker) Sound.hit(damage)
    hooks.onDamage(victim, attacker)
}

function findMeleeTarget(attacker, hit, targets) {
    const segX = hit.hitX - attacker.x
    const segY = hit.hitY - attacker.y
    const segLenSq = segX * segX + segY * segY || 1
    const radius = PhysicsConstants.GAUNTLET_PLAYER_RADIUS

    let closest = null
    let closestT = Infinity
    for (const target of targets) {
        if (!target || target.dead || target === attacker) continue
        const t = clamp(
            ((target.x - attacker.x) * segX + (target.y - attacker.y) * segY) / segLenSq,
            0,
            1,
        )
        const dx = target.x - (attacker.x + segX * t)
        const dy = target.y - (attacker.y + segY * t)
        if (dx * dx + dy * dy > radius * radius) continue
        if (t < closestT) {
            closest = target
            closestT = t
        }
    }
    return closest
}

function resolveHitscanImpact(attacker, shot, targets) {
    if (!shot?.trace) return null
    const { startX, startY } = shot
    const endX = shot.trace.x
    const endY = shot.trace.y

    let closest = null
    let closestT = Infinity
    for (const target of targets) {
        if (!target || target.dead || target === attacker) continue
        const box = getPlayerHitbox(target, PhysicsConstants.HITSCAN_AABB_PADDING)
        const t = segmentAabbT(startX, startY, endX, endY, box)
        if (t != null && t < closestT) {
            closest = target
            closestT = t
        }
    }

    if (!closest) return { x: endX, y: endY, target: null }
    return {
        x: startX + (endX - startX) * closestT,
        y: startY + (endY - startY) * closestT,
        target: closest,
    }
}

function weaponTip(player, offset) {
    const origin = Physics.fireOrigin(player)
    return {
        x: origin.x + Math.cos(player.aimAngle) * offset,
        y: origin.y + Math.sin(player.aimAngle) * offset,
    }
}

function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val
}

function weaponItem(weaponId) {
    return { kind: 'weapon', weaponId, respawn: PhysicsConstants.WEAPON_RESPAWN[weaponId] }
}
