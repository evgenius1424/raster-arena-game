import { hypot } from '../core/math'
import { Sound } from '../audio/sound'
import { WeaponId } from '../core/weaponId'
import { itemPosition } from '../game/items'
import { Map, type Item } from '../game/map'
import { Match } from '../game/match'
import { Physics, PhysicsConstants } from '../game/physics'
import type { Player } from '../game/player'
import { Projectiles } from '../game/projectiles'
import { Render } from '../render'
import { readEvents, type SimRows } from '../game/simRows'
import type { SimEvent, SimEventOf } from '../net/protocol'
import type { RailShot } from '../render/effects'
import { noteHit } from '../render/motion'
import type { Point } from '../themes/types'

const GAUNTLET_SPARK_OFFSET = PhysicsConstants.GAUNTLET_RANGE
const MELEE_HIT_DISTANCE = PhysicsConstants.GAUNTLET_RANGE * 2

interface SimEventOptions {
    getPlayers(): Player[]
    localPlayer: Player
    onDamage?(victim: Player, attacker: Player | null): void
    announceKill?: typeof Match.announceKill
}

export type SimEvents = ReturnType<typeof createSimEvents>

export function createSimEvents({
    getPlayers,
    localPlayer,
    onDamage = () => {},
    announceKill = Match.announceKill,
}: SimEventOptions) {
    let seenItems = false

    return { read, forgetItems }

    function read(rows: SimRows) {
        readEvents(rows, apply)
        Projectiles.sync(rows)
        Map.syncItems(rows, seenItems ? announceItem : undefined)
        seenItems = true
    }

    function apply(event: SimEvent) {
        switch (event.type) {
            case 'weapon_fired': {
                const player = playerById(event.player_id)
                if (player) Sound.fire(player, event.weapon_id)
                if (player && event.weapon_id === WeaponId.SHAFT) Render.holdBeam(player)
                break
            }
            case 'projectile_spawn':
                Projectiles.spawnFromEvent(event)
                break
            case 'explosion':
                Render.addExplosion(event.x, event.y, event.kind, Projectiles.remove(event.id))
                Sound.explode(event.kind, event.x, event.y)
                break
            case 'rail':
                Render.addRailShot(beam(event))
                break
            case 'bullet_impact':
                addBulletImpact(event)
                break
            case 'gauntlet':
                addGauntletSpark(event, playerById(event.player_id))
                break
            case 'damage':
                applyDamage(event)
                break
        }
    }

    function forgetItems() {
        seenItems = false
    }

    function applyDamage(event: SimEventOf<'damage'>) {
        const target = playerById(event.target_id)
        if (!target) return
        const attacker = playerById(event.attacker_id)
        if (attacker === localPlayer && target !== localPlayer) Sound.hit(event.amount)
        if (attacker && attacker !== target && isMeleeHit(attacker, target)) {
            Sound.meleeHit(attacker)
        }
        noteHit(target, attacker)
        onDamage(target, attacker)
        if (event.killed) {
            announceKill(target.id, event.attacker_id, attacker?.currentWeapon ?? null, {
                attackerHealth: Math.max(0, attacker?.health ?? 0),
            })
            Sound.death(target, event.amount)
        } else {
            Sound.pain(target, event.amount)
        }
    }

    function addBulletImpact(event: SimEventOf<'bullet_impact'>) {
        const shooter = playerById(event.player_id)
        Render.addBulletImpact(event.x, event.y, {
            radius: event.radius,
            dx: shooter ? event.x - shooter.x : undefined,
            dy: shooter ? event.y - shooter.y : undefined,
        })
        for (const player of getPlayers()) if (isStruck(player, event)) return
        Sound.impact(event.x, event.y)
    }

    function playerById(id: number) {
        for (const player of getPlayers()) if (player.id === id) return player
        return null
    }

    function announceItem(item: Item) {
        const at = itemPosition(item)
        if (item.active) return Sound.itemRespawn(item.type, at)
        const near =
            hypot(localPlayer.x - at.x, localPlayer.y - at.y) <=
            PhysicsConstants.PICKUP_RADIUS * 1.5
        Sound.pickup(item.type, at, near ? localPlayer : null)
    }
}

function isStruck(player: Player, { x, y }: Point) {
    return (
        !player.dead &&
        Math.abs(player.x - x) < PhysicsConstants.TILE_W / 2 &&
        Math.abs(player.y - y) <= PhysicsConstants.PLAYER_HALF_H
    )
}

function isMeleeHit(attacker: Player, target: Player) {
    return (
        attacker.currentWeapon === WeaponId.GAUNTLET &&
        hypot(attacker.x - target.x, attacker.y - target.y) < MELEE_HIT_DISTANCE
    )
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
