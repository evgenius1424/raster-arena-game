import { Sound, WeaponId } from '../core/helpers'
import { PhysicsConstants } from './physics'
import { Map } from './map'
import { DEFAULT_MODEL, DEFAULT_SKIN } from '../core/models'
import { Weapons } from './weapons'
import { createInputFrame } from './input'
import { Match } from './match'

const HALF_PI = Math.PI / 2
const TWO_PI = Math.PI * 2

let nextPlayerId = 0

export class Player {
    id = nextPlayerId++
    model = DEFAULT_MODEL
    skin = DEFAULT_SKIN

    x = 0
    y = 0
    prevX = 0
    prevY = 0
    visualCorrectionX = 0
    visualCorrectionY = 0
    velocityX = 0
    velocityY = 0

    keyUp = false
    keyDown = false
    keyLeft = false
    keyRight = false
    crouch = false

    doublejumpCountdown = 0
    speedJump = 0

    cacheOnGround = false
    cacheBrickOnHead = false
    cacheBrickCrouchOnHead = false

    health = PhysicsConstants.MAX_HEALTH
    armor = 0
    dead = false
    respawnTimer = 0
    spawnProtection = 0

    aimAngle = 0
    prevAimAngle = 0
    facingLeft = false
    weapons = PhysicsConstants.DEFAULT_AMMO.map((ammo) => ammo !== 0)
    ammo = createAmmoArray()
    currentWeapon = WeaponId.MACHINE
    fireCooldown = 0
    input = createInputFrame()

    quadDamage = false
    quadTimer = 0

    constructor(options = {}) {
        if (options.model) this.model = options.model
        if (options.skin) this.skin = options.skin
    }

    setX(newX) {
        this.x = newX
    }

    setY(newY) {
        this.y = newY
    }

    setXY(newX, newY) {
        this.x = newX
        this.y = newY
    }

    isOnGround() {
        return this.cacheOnGround
    }
    isBrickOnHead() {
        return this.cacheBrickOnHead
    }
    isBrickCrouchOnHead() {
        return this.cacheBrickCrouchOnHead
    }

    update() {
        if (this.fireCooldown > 0) this.fireCooldown--
        if (this.spawnProtection > 0) this.spawnProtection--

        if (this.dead && this.respawnTimer > 0) {
            this.respawnTimer--
        }

        if (this.quadDamage && --this.quadTimer <= 0) {
            this.quadDamage = false
        }
    }

    decayVisualCorrection(factor = 0.85) {
        this.visualCorrectionX *= factor
        this.visualCorrectionY *= factor
        if (Math.abs(this.visualCorrectionX) < 0.01) this.visualCorrectionX = 0
        if (Math.abs(this.visualCorrectionY) < 0.01) this.visualCorrectionY = 0
    }

    // Check and handle respawn for local player
    checkRespawn() {
        if (this.dead && this.respawnTimer <= 0 && Match.canRespawn(this.id)) {
            this.respawn()
            return true
        }
        return false
    }

    canFire() {
        if (this.dead || this.fireCooldown > 0) return false
        const ammo = this.ammo[this.currentWeapon]
        return this.weapons[this.currentWeapon] && (ammo === -1 || ammo > 0)
    }

    fire() {
        if (!this.canFire()) return null

        if (this.ammo[this.currentWeapon] !== -1) {
            this.ammo[this.currentWeapon]--
        }

        this.fireCooldown = Weapons.getFireRate(this.currentWeapon)
        return Weapons.fire(this, this.currentWeapon)
    }

    switchWeapon(weaponId) {
        if (weaponId >= 0 && weaponId < PhysicsConstants.WEAPON_COUNT && this.weapons[weaponId]) {
            this.currentWeapon = weaponId
        }
    }

    giveWeapon(weaponId, ammo) {
        this.weapons[weaponId] = true
        if (this.ammo[weaponId] !== -1) {
            this.ammo[weaponId] = Math.min(
                this.ammo[weaponId] + ammo,
                PhysicsConstants.MAX_AMMO[weaponId],
            )
        }
    }

    giveHealth(amount, max = PhysicsConstants.MAX_HEALTH) {
        this.health = Math.min(this.health + amount, max)
    }

    giveArmor(amount) {
        this.armor = Math.min(this.armor + amount, PhysicsConstants.MAX_ARMOR)
    }

    takeDamage(damage, attackerId) {
        if (this.dead || this.spawnProtection > 0) return
        const team = Match.teamOf(this.id)
        if (attackerId !== this.id && team !== 0 && team === Match.teamOf(attackerId)) return

        let actual =
            attackerId === this.id ? damage * PhysicsConstants.SELF_DAMAGE_REDUCTION : damage

        if (this.armor > 0) {
            const armorDamage = Math.min(
                Math.floor(actual * PhysicsConstants.ARMOR_ABSORPTION),
                this.armor,
            )
            this.armor -= armorDamage
            actual -= armorDamage
        }

        let rounded = Math.floor(actual)
        if (Match.rules.instakill && attackerId !== this.id && rounded > 0) {
            rounded = Math.max(rounded, this.health)
        }
        this.health -= rounded
        if (rounded > 0 && attackerId !== this.id) Match.recordHit(attackerId)

        if (this.health <= 0) {
            this.die()
            Match.recordKill(this, attackerId)
        } else if (rounded > 0) {
            Sound.pain(this, rounded)
        }
    }

    drain(amount) {
        if (this.dead) return
        const fromArmor = Math.min(this.armor, amount)
        this.armor -= fromArmor
        this.health -= amount - fromArmor
        if (this.health > 0) return
        this.die()
        Match.recordKill(this, this.id)
    }

    die() {
        this.dead = true
        this.respawnTimer = PhysicsConstants.RESPAWN_TIME
        Sound.death(this, this.health <= PhysicsConstants.GIB_THRESHOLD)
    }

    respawn() {
        const spawn = Map.getRandomRespawn()
        if (spawn) {
            this.setXY(
                spawn.col * PhysicsConstants.TILE_W + PhysicsConstants.SPAWN_OFFSET_X,
                spawn.row * PhysicsConstants.TILE_H - PhysicsConstants.PLAYER_HALF_H,
            )
        }
        this.prevX = this.x
        this.prevY = this.y
        this.prevAimAngle = this.aimAngle

        this.health = PhysicsConstants.MAX_HEALTH
        this.armor = 0
        this.dead = false
        this.velocityX = 0
        this.velocityY = 0
        this.quadDamage = false
        this.quadTimer = 0
        this.spawnProtection = PhysicsConstants.SPAWN_PROTECTION
        this.fireCooldown = 0
        this.applyLoadout(Match.rules.loadout)
    }

    applyLoadout(loadout) {
        this.armor = 0
        this.ammo = createAmmoArray()
        this.weapons = this.ammo.map((ammo) => ammo !== 0)
        this.currentWeapon = WeaponId.MACHINE
        if (loadout === 'lance') {
            this.weapons = Array(PhysicsConstants.WEAPON_COUNT).fill(false)
            this.weapons[WeaponId.RAIL] = true
            this.ammo = Array(PhysicsConstants.WEAPON_COUNT).fill(0)
            this.ammo[WeaponId.RAIL] = -1
            this.currentWeapon = WeaponId.RAIL
            this.armor = 0
        } else if (loadout === 'full') {
            this.ammo = [...PhysicsConstants.FULL_AMMO]
            this.weapons = this.ammo.map((ammo) => ammo !== 0)
            this.currentWeapon = WeaponId.ROCKET
            this.armor = 100
        }
    }

    updateAimAngle(delta, facingLeft) {
        if (facingLeft) {
            const offset = clamp(normalizeAngle(this.aimAngle - Math.PI) + delta, -HALF_PI, HALF_PI)
            this.aimAngle = normalizeAngle(Math.PI + offset)
        } else {
            this.aimAngle = normalizeAngle(clamp(this.aimAngle + delta, -HALF_PI, HALF_PI))
        }
    }
}

function createAmmoArray() {
    return Array.from(
        { length: PhysicsConstants.WEAPON_COUNT },
        (_, i) => PhysicsConstants.DEFAULT_AMMO[i] ?? 0,
    )
}

function normalizeAngle(angle) {
    while (angle > Math.PI) angle -= TWO_PI
    while (angle < -Math.PI) angle += TWO_PI
    return angle
}

function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val
}
