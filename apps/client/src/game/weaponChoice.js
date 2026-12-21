export const PickupSwitch = Object.freeze({ BETTER: 'better', ALWAYS: 'always', NEVER: 'never' })

const WEAPON_STRENGTH = Object.freeze([0, 1, 3, 2, 6, 7, 4, 5, 8])

export function hasAmmo(player, weaponId) {
    return player.weapons[weaponId] && player.ammo[weaponId] !== 0
}

export function cycleWeapon(player, direction) {
    const total = player.weapons.length
    for (let step = 1; step < total; step++) {
        const next = (player.currentWeapon + direction * step + total * step) % total
        if (hasAmmo(player, next)) return next
    }
    return -1
}

function strongestWeapon(player) {
    let best = -1
    for (let id = 0; id < player.weapons.length; id++) {
        if (hasAmmo(player, id) && (best < 0 || WEAPON_STRENGTH[id] > WEAPON_STRENGTH[best]))
            best = id
    }
    return best
}

export function createWeaponTracker() {
    return { ready: false, usable: [] }
}

export function chooseAutoSwitch(tracker, player, input, mode) {
    if (player.dead) {
        tracker.ready = false
        return
    }
    const picked = tracker.ready ? newlyUsableWeapon(tracker.usable, player) : -1
    const ranDry =
        tracker.ready &&
        tracker.usable[player.currentWeapon] &&
        !hasAmmo(player, player.currentWeapon)
    remember(tracker, player)
    if (input.weaponSwitch >= 0 || input.weaponScroll) return
    if (picked >= 0 && shouldTakePickup(player, picked, mode)) {
        input.weaponSwitch = picked
        return
    }
    if (ranDry || (input.fire && !hasAmmo(player, player.currentWeapon))) {
        const best = strongestWeapon(player)
        if (best >= 0 && best !== player.currentWeapon) input.weaponSwitch = best
    }
}

function shouldTakePickup(player, weaponId, mode) {
    if (mode === PickupSwitch.NEVER || weaponId === player.currentWeapon) return false
    if (mode === PickupSwitch.ALWAYS) return true
    return (
        !hasAmmo(player, player.currentWeapon) ||
        WEAPON_STRENGTH[weaponId] > WEAPON_STRENGTH[player.currentWeapon]
    )
}

function newlyUsableWeapon(usable, player) {
    let picked = -1
    for (let id = 0; id < player.weapons.length; id++) {
        if (usable[id] || !hasAmmo(player, id)) continue
        if (picked < 0 || WEAPON_STRENGTH[id] > WEAPON_STRENGTH[picked]) picked = id
    }
    return picked
}

function remember(tracker, player) {
    for (let id = 0; id < player.weapons.length; id++) tracker.usable[id] = hasAmmo(player, id)
    tracker.ready = true
}
