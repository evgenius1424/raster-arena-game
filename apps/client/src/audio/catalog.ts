import type { SoundId } from '../themes/types'

export type Bus = 'weapon' | 'world' | 'players' | 'items' | 'feedback' | 'ambience' | 'ui'

export interface SoundMeta {
    bus: Bus
    reach: number
    priority: number
    variants: number
    far?: boolean
    centred?: boolean
    protect?: boolean
    duck?: number
}

export const BUSES: Record<Bus, number> = {
    weapon: 0.85,
    world: 0.9,
    players: 0.8,
    items: 0.8,
    feedback: 0.7,
    ambience: 0.35,
    ui: 0.6,
}

export const SOUND_META: Record<SoundId, SoundMeta> = {
    melee: fire(3),
    meleeHit: meta('weapon', 20, 0.8, 3),
    machine: fire(4),
    shotgun: fire(3),
    shotgunRack: meta('weapon', 12, 0.35, 2),
    grenade: fire(3),
    rocket: fire(3),
    rail: fire(2),
    railHum: meta('weapon', 10, 0.3, 1),
    plasma: fire(4),
    shaftStart: fire(2),
    shaftLoop: meta('weapon', 40, 0.8, 1),
    shaftStop: meta('weapon', 30, 0.5, 2),
    bfg: fire(2),
    noAmmo: meta('weapon', 8, 0.5, 2),
    weaponSwitch: meta('weapon', 8, 0.4, 2),
    ricochet: meta('world', 14, 0.2, 4),
    rocketFly: meta('world', 18, 0.5, 1),
    plasmaFly: meta('world', 9, 0.3, 1),
    bfgFly: meta('world', 26, 0.6, 1),
    grenadeBounce: meta('world', 16, 0.4, 3),
    explodeRocket: { ...meta('world', 48, 1, 3), far: true, duck: 4 },
    explodeGrenade: { ...meta('world', 48, 1, 3), far: true, duck: 4 },
    explodePlasma: meta('world', 18, 0.45, 4),
    explodeBfg: { ...meta('world', 60, 1, 2), far: true, duck: 6 },
    footstep: meta('players', 9, 0.3, 4),
    jump: meta('players', 12, 0.4, 3),
    land: meta('players', 12, 0.45, 3),
    pain25: meta('players', 22, 0.65, 3),
    pain50: meta('players', 22, 0.7, 3),
    pain75: meta('players', 24, 0.75, 3),
    pain100: meta('players', 26, 0.8, 3),
    death: meta('players', 32, 0.85, 3),
    gib: { ...meta('players', 36, 0.9, 3), duck: 2 },
    respawn: meta('players', 26, 0.6, 2),
    pickupHealth5: meta('items', 14, 0.5, 2),
    pickupHealth25: meta('items', 16, 0.55, 2),
    pickupHealth50: meta('items', 18, 0.6, 2),
    pickupMega: meta('items', 32, 0.85, 1),
    pickupArmor: meta('items', 18, 0.6, 2),
    pickupArmorHeavy: meta('items', 30, 0.8, 1),
    pickupWeapon: meta('items', 16, 0.6, 2),
    pickupPower: meta('items', 40, 0.9, 1),
    powerHum: meta('items', 20, 0.6, 1),
    powerFire: fire(2),
    powerWarn: meta('items', 22, 0.85, 1),
    powerEnd: meta('items', 22, 0.8, 1),
    itemRespawn: meta('items', 22, 0.5, 2),
    itemRespawnBig: meta('items', 40, 0.8, 1),
    hit: feedback(),
    kill: feedback(),
    matchStart: ui(),
    countdownTick: ui(),
    fight: ui(),
    clockWarn: ui(),
    readyUp: ui(),
    leadTaken: ui(),
    leadLost: ui(),
    matchEnd: ui(),
    teleportIn: meta('world', 24, 0.7, 2),
    teleportOut: meta('world', 24, 0.7, 2),
    teleportHum: meta('ambience', 8, 0.25, 1),
    jumpPad: meta('world', 18, 0.5, 2),
    lavaLoop: meta('ambience', 10, 0.3, 1),
    lavaSizzle: meta('world', 16, 0.6, 3),
    splashIn: meta('world', 16, 0.5, 3),
    splashOut: meta('world', 14, 0.45, 3),
    ambience: { ...meta('ambience', 1, 0.2, 1), centred: true },
    uiTick: ui(),
}

function meta(bus: Bus, reach: number, priority: number, variants: number): SoundMeta {
    return { bus, reach, priority, variants }
}

function fire(variants: number): SoundMeta {
    return { bus: 'weapon', reach: 40, priority: 0.8, variants, far: true }
}

function feedback(): SoundMeta {
    return { bus: 'feedback', reach: 1, priority: 1, variants: 1, centred: true, protect: true }
}

function ui(): SoundMeta {
    return { bus: 'ui', reach: 1, priority: 1, variants: 1, centred: true, protect: true }
}
