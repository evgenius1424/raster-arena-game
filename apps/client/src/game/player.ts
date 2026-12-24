import { WeaponId } from '../core/weaponId'
import { PhysicsConstants } from './physics'
import { DEFAULT_SKIN } from '../core/outfits'
import { createInputFrame } from './input'

const CORRECTION_KEPT_PER_MS = 0.99
// A field that starts whole and turns into a fraction makes V8 rebuild its object and drop fast code.
const FRACTION = 0.5

let nextPlayerId = 1

export class Player {
    id = nextPlayerId++
    skin = DEFAULT_SKIN
    look = 0

    x = FRACTION
    y = FRACTION
    prevX = FRACTION
    prevY = FRACTION
    visualCorrectionX = FRACTION
    visualCorrectionY = FRACTION
    velocityX = FRACTION
    velocityY = FRACTION

    keyUp = false
    keyDown = false
    keyLeft = false
    keyRight = false
    crouch = false

    doublejumpCountdown = 0
    speedJump = FRACTION

    cacheOnGround = false

    health = PhysicsConstants.MAX_HEALTH
    armor = 0
    dead = false
    respawnTimer = 0
    spawnProtection = 0

    aimAngle = FRACTION
    prevAimAngle = FRACTION
    facingLeft = false
    weapons = PhysicsConstants.DEFAULT_AMMO.map((ammo) => ammo !== 0)
    ammo = createAmmoArray()
    currentWeapon = WeaponId.MACHINE
    fireCooldown = 0
    input = createInputFrame()

    boosted = false
    boostTimer = 0

    constructor() {
        this.x = this.y = this.prevX = this.prevY = 0
        this.visualCorrectionX = this.visualCorrectionY = 0
        this.velocityX = this.velocityY = this.speedJump = 0
        this.aimAngle = this.prevAimAngle = 0
    }

    isOnGround() {
        return this.cacheOnGround
    }

    decayVisualCorrection(elapsedMs: number) {
        const factor = CORRECTION_KEPT_PER_MS ** elapsedMs
        this.visualCorrectionX *= factor
        this.visualCorrectionY *= factor
        if (Math.abs(this.visualCorrectionX) < 0.01) this.visualCorrectionX = 0
        if (Math.abs(this.visualCorrectionY) < 0.01) this.visualCorrectionY = 0
    }

    switchWeapon(weaponId: number) {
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
