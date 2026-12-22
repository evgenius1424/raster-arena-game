import { WeaponId } from '../core/weaponId'
import { PhysicsConstants } from './physics'
import { DEFAULT_SKIN } from '../core/skins'
import { createInputFrame } from './input'

let nextPlayerId = 1

export class Player {
    id = nextPlayerId++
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

    boosted = false
    boostTimer = 0

    constructor(options = {}) {
        if (options.skin) this.skin = options.skin
    }

    isOnGround() {
        return this.cacheOnGround
    }

    update() {
        if (this.fireCooldown > 0) this.fireCooldown--
        if (this.spawnProtection > 0) this.spawnProtection--

        if (this.dead && this.respawnTimer > 0) {
            this.respawnTimer--
        }

        if (this.boosted && --this.boostTimer <= 0) {
            this.boosted = false
        }
    }

    decayVisualCorrection(factor = 0.85) {
        this.visualCorrectionX *= factor
        this.visualCorrectionY *= factor
        if (Math.abs(this.visualCorrectionX) < 0.01) this.visualCorrectionX = 0
        if (Math.abs(this.visualCorrectionY) < 0.01) this.visualCorrectionY = 0
    }

    switchWeapon(weaponId) {
        if (weaponId >= 0 && weaponId < PhysicsConstants.WEAPON_COUNT && this.weapons[weaponId]) {
            this.currentWeapon = weaponId
        }
    }
}

function createAmmoArray() {
    return Array.from(
        { length: PhysicsConstants.WEAPON_COUNT },
        (_, i) => PhysicsConstants.DEFAULT_AMMO[i] ?? 0,
    )
}
