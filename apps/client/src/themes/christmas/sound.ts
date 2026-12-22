import {
    bell,
    blast,
    boom,
    chimes,
    crack,
    grunt,
    hiss,
    loopVoice,
    metal,
    rumble,
    thump,
    tone,
} from '../../audio/kit'
import { layer } from '../../audio/layers'
import type { RoomStyle, SoundId, SoundPreset, Voice } from '../types'

const C5 = 523,
    D5 = 587,
    E5 = 659,
    G5 = 784,
    A5 = 880,
    C6 = 1047

export const CHRISTMAS_ROOM: RoomStyle = { seconds: 0.6, tone: 0.36, early: 0.5, level: 0.12 }

export const CHRISTMAS_SOUND: Record<SoundId, SoundPreset> = {
    melee: {
        voices: [
            hiss(700, 2500, 0.1, 0.55, { attack: 0.022 }),
            thump(160, 0.06, 0.34),
            bell(620, 0.07, 0.1),
        ],
    },
    meleeHit: {
        ...layer('meleeHit', 'strike', 0.55),
        gain: 2.3,
        voices: [
            thump(110, 0.09, 0.6),
            crack(1500, 0.035, 0.5),
            crack(2300, 0.03, 0.26, { delay: 0.028 }),
        ],
    },
    machine: {
        ...layer('machine', 'bolt', 0.5),
        gain: 1.45,
        voices: [
            thump(142, 0.06, 0.5),
            crack(1180, 0.026, 0.42),
            tone(392, 0.03, 0.14, { to: 262 }),
            crack(900, 0.026, 0.24, { delay: 0.036 }),
        ],
        limit: 4,
        vary: 0.045,
        spread: 0.035,
    },
    shotgun: {
        ...layer('shotgun', 'scatter', 0.8),
        gain: 2,
        voices: [
            boom(112, 0.18, 0.6),
            crack(1500, 0.07, 0.58),
            hiss(3600, 900, 0.17, 0.3, { delay: 0.02 }),
            ...chimes([E5, G5, C6], 0.026, 0.07, 0.07),
        ],
    },
    shotgunRack: {
        ...layer('shotgunRack', 'rack', 0.4),
        voices: [crack(1050, 0.05, 0.34), thump(210, 0.04, 0.24, { delay: 0.075 })],
    },
    grenade: {
        ...layer('grenade', 'tube', 0.6),
        gain: 1.0,
        voices: [
            thump(98, 0.14, 0.58),
            tone(262, 0.11, 0.26, { to: 440 }),
            hiss(1700, 700, 0.12, 0.24),
            bell(A5, 0.09, 0.11, { delay: 0.05 }),
        ],
    },
    rocket: {
        ...layer('rocket', 'jet', 0.6),
        gain: 2.2,
        voices: [
            boom(74, 0.2, 0.5),
            hiss(1200, 3800, 0.3, 0.4, { attack: 0.03 }),
            tone(520, 0.26, 0.09, { to: 1050, attack: 0.03 }),
            rumble(480, 1400, 0.24, 0.5, { attack: 0.02 }),
        ],
    },
    rail: {
        gain: 1.1,
        voices: [
            crack(2100, 0.04, 0.7),
            thump(124, 0.16, 0.66),
            hiss(4200, 700, 0.15, 0.36),
            bell(C6, 0.2, 0.17, { delay: 0.012 }),
            bell(1568, 0.16, 0.08, { delay: 0.045 }),
        ],
    },
    railHum: {
        gain: 1.8,
        voices: [bell(G5, 0.12, 0.13), bell(C6, 0.14, 0.11, { delay: 0.08 })],
        limit: 1,
    },
    plasma: {
        gain: 1.25,
        voices: [
            thump(190, 0.06, 0.5),
            hiss(1900, 600, 0.07, 0.42),
            crack(900, 0.03, 0.26, { delay: 0.012 }),
        ],
    },
    shaftStart: {
        voices: [
            hiss(900, 3000, 0.09, 0.42),
            ...chimes([G5, C6], 0.03, 0.09, 0.14),
            thump(170, 0.05, 0.26),
        ],
    },
    shaftLoop: {
        ...bed(
            2,
            crack(1500, 0, 0.26, { tremolo: [17, 0.5] }),
            crack(780, 0, 0.32, { tremolo: [8, 0.4] }),
            tone(196, 0, 0.1, { vibrato: [6, 0.05] }),
            tone(392, 0, 0.045, { tremolo: [11, 0.6] }),
        ),
        gain: 1.45,
    },
    shaftStop: { gain: 1.35, voices: [hiss(2200, 520, 0.1, 0.34), bell(G5, 0.08, 0.12)] },
    bfg: {
        gain: 1.7,
        voices: [
            boom(66, 0.28, 0.66),
            ...chimes([C5, G5, C6], 0.045, 0.24, 0.13),
            rumble(1100, 260, 0.3, 0.6),
            crack(900, 0.12, 0.36),
        ],
    },
    noAmmo: { voices: [crack(1000, 0.035, 0.24), thump(240, 0.035, 0.18)] },
    weaponSwitch: { voices: [crack(760, 0.06, 0.26), bell(E5, 0.05, 0.1, { delay: 0.04 })] },
    ricochet: { voices: [crack(1700, 0.04, 0.32), bell(1100, 0.09, 0.09)] },
    rocketFly: {
        ...bed(1.6, crack(1600, 0, 0.16, { tremolo: [21, 0.35] }), rumble(800, 800, 0, 0.26)),
        gain: 1.5,
    },
    plasmaFly: { ...bed(1.3, crack(900, 0, 0.12), rumble(500, 500, 0, 0.09)), gain: 2 },
    bfgFly: {
        ...bed(
            1.7,
            rumble(560, 560, 0, 0.24),
            tone(C5, 0, 0.045, { tremolo: [5, 0.5] }),
            tone(G5, 0, 0.03, { tremolo: [7, 0.5] }),
        ),
        gain: 1.8,
    },
    grenadeBounce: {
        gain: 1.4,
        ...layer('grenadeBounce', 'shell', 0.22),
        voices: [thump(190, 0.06, 0.34), crack(800, 0.045, 0.2), bell(740, 0.07, 0.09)],
    },
    explodeRocket: {
        gain: 1.6,
        ...layer('explodeRocket', 'blast', 0.68),
        voices: [...blast(82, 0.25, 0.58), ...sparkle(0.1, 0.12)],
    },
    explodeGrenade: {
        gain: 1.7,
        ...layer('explodeGrenade', 'debris', 0.66),
        voices: [...blast(108, 0.2, 0.52), hiss(2600, 900, 0.26, 0.26), ...sparkle(0.07, 0.09)],
    },
    explodePlasma: {
        voices: [thump(150, 0.09, 0.5), hiss(2400, 700, 0.12, 0.44), crack(1000, 0.05, 0.3)],
    },
    explodeBfg: {
        ...layer('explodeBfg', 'quake', 0.55),
        voices: [...blast(60, 0.34, 0.6), ...chimes([C5, E5, G5, C6], 0.05, 0.3, 0.09)],
    },
    footstep: {
        ...layer('footstep', 'step', 0.16),
        gain: 1.3,
        voices: [
            crack(760, 0.04, 0.42, { attack: 0.006 }),
            crack(1250, 0.05, 0.36, { delay: 0.024, attack: 0.01 }),
            thump(104, 0.045, 0.28),
        ],
        limit: 8,
        vary: 0.1,
        spread: 0.06,
    },
    jump: { voices: [thump(140, 0.08, 0.3), hiss(700, 1800, 0.12, 0.3)] },
    land: {
        ...layer('land', 'land', 0.3),
        gain: 1.2,
        voices: [
            thump(86, 0.11, 0.5),
            crack(700, 0.09, 0.44, { attack: 0.006 }),
            crack(1300, 0.08, 0.28, { delay: 0.03, attack: 0.012 }),
        ],
    },
    pain25: pain(168, 0.11, 0.34),
    pain50: pain(150, 0.15, 0.38),
    pain75: pain(130, 0.19, 0.56),
    pain100: pain(108, 0.25, 0.7),
    death: {
        gain: 1.7,
        voices: [
            ...grunt(126, 560, 0.3, 0.48),
            thump(88, 0.16, 0.42, { delay: 0.05 }),
            crack(720, 0.16, 0.32, { delay: 0.05 }),
        ],
    },
    gib: { gain: 1.7, voices: [...blast(105, 0.14, 0.42), hiss(2000, 700, 0.18, 0.32)] },
    respawn: jingle([C5, E5, G5], 0.06),
    pickupHealth5: { ...jingle([1047, 1319], 0.05), gain: 0.62 },
    pickupHealth25: jingle([E5, A5], 0.055),
    pickupHealth50: jingle([C5, E5, G5], 0.055),
    pickupMega: { ...jingle([C5, G5, E5, C6], 0.07), gain: 1.9 },
    pickupArmor: knit(330, 1.5),
    pickupArmorHeavy: knit(247, 2.9),
    pickupWeapon: {
        voices: [
            hiss(1200, 2600, 0.08, 0.3),
            thump(160, 0.06, 0.26, { delay: 0.05 }),
            bell(E5, 0.1, 0.16, { delay: 0.06 }),
            bell(G5, 0.12, 0.13, { delay: 0.11 }),
        ],
    },
    pickupBoost: { ...jingle([G5, A5, C6, 1319], 0.06), gain: 2.1 },
    boostHum: {
        ...bed(1.5, rumble(460, 460, 0, 0.2), tone(196, 0, 0.06, { tremolo: [4, 0.4] })),
        gain: 1.4,
    },
    boostFire: { voices: [thump(190, 0.08, 0.3), bell(E5, 0.08, 0.15)] },
    boostWarn: jingle([A5, E5], 0.09),
    boostEnd: { ...jingle([G5, E5, C5], 0.08), gain: 1.3 },
    itemRespawn: jingle([C5, G5], 0.06),
    itemRespawnBig: { ...jingle([C5, E5, G5], 0.07), gain: 1.5 },
    hit: {
        voices: [tone(G5, 0.053, 0.27), tone(1175, 0.043, 0.1, { delay: 0.014 })],
        vary: 0.01,
        limit: 3,
    },
    kill: {
        voices: [
            bell(C6, 0.2, 0.22),
            bell(1319, 0.26, 0.2, { delay: 0.07 }),
            ...shaker(0, 0.1),
            ...shaker(0.07, 0.1),
        ],
        vary: 0,
        limit: 2,
    },
    matchStart: { ...carol([E5, E5, E5], [0, 0.17, 0.34]), gain: 1.3 },
    countdownTick: { ...jingle([D5], 0), gain: 1.4 },
    fight: { ...jingle([G5, C6], 0.09), gain: 1.6 },
    clockWarn: jingle([C6, G5], 0.1),
    readyUp: jingle([C5, G5], 0.07),
    leadTaken: { ...jingle([C5, E5, G5, C6], 0.07), gain: 1.1 },
    leadLost: jingle([G5, E5, D5], 0.09),
    matchEnd: carol([E5, G5, C5, D5, E5], [0, 0.17, 0.34, 0.595, 0.68]),
    teleportIn: jingle([392, D5, G5], 0.05),
    teleportOut: jingle([G5, D5, 392], 0.05),
    teleportHum: bed(1.7, rumble(480, 480, 0, 0.32)),
    jumpPad: { gain: 1.4, voices: [thump(148, 0.14, 0.42), tone(247, 0.14, 0.24, { to: E5 })] },
    lavaLoop: bed(2.4, rumble(700, 700, 0, 0.38), crack(1040, 0, 0.12)),
    lavaSizzle: { voices: [hiss(2460, 710, 0.18, 0.36)] },
    splashIn: { voices: [thump(104, 0.11, 0.34), hiss(2800, 640, 0.22, 0.41)] },
    splashOut: { voices: [hiss(1540, 2700, 0.16, 0.34)] },
    ambience: bed(
        9.73,
        rumble(300, 300, 0, 0.13, { tremolo: [0.21, 0.4] }),
        crack(420, 0, 0.09, { bq: 1.8, tremolo: [0.31, 0.5] }),
        crack(690, 0, 0.032, { bq: 3, tremolo: [0.1, 0.6] }),
    ),
    uiTick: { voices: [bell(A5, 0.03, 0.2)], vary: 0, limit: 2 },
}

function bed(seconds: number, ...voices: Voice[]): SoundPreset {
    return { loop: true, voices: voices.map((v) => loopVoice(v, seconds)) }
}

function pain(pitch: number, duration: number, level: number): SoundPreset {
    return { voices: [...grunt(pitch, 640, duration, level), thump(pitch, 0.07, level)], limit: 2 }
}

function jingle(pitches: number[], gap: number): SoundPreset {
    return {
        voices: [...chimes(pitches, gap, 0.15, 0.24), ...shaker(0, 0.07)],
        vary: 0,
    }
}

function carol(pitches: number[], starts: number[]): SoundPreset {
    return {
        voices: pitches.flatMap((pitch, i) => [
            bell(pitch, 0.26, 0.24, { delay: starts[i] }),
            tone(pitch / 2, 0.16, 0.12, { delay: starts[i] }),
            ...shaker(starts[i]!, 0.09),
        ]),
        vary: 0,
    }
}

function shaker(delay: number, volume: number): Voice[] {
    return [
        crack(3400, 0.03, volume, { bq: 3, delay }),
        crack(4300, 0.04, volume * 0.6, { bq: 4, delay: delay + 0.012 }),
    ]
}

function sparkle(delay: number, volume: number): Voice[] {
    return [
        crack(2600, 0.05, volume, { bq: 3, delay }),
        crack(3300, 0.06, volume, { bq: 3, delay: delay + 0.055 }),
        crack(2100, 0.07, volume * 0.8, { bq: 3, delay: delay + 0.12 }),
    ]
}

function knit(pitch: number, gain: number): SoundPreset {
    return {
        gain,
        voices: [
            crack(620, 0.08, 0.3, { attack: 0.012 }),
            thump(150, 0.07, 0.28),
            metal(pitch, 0.08, 0.12, { delay: 0.05 }),
            bell(pitch * 2, 0.13, 0.16, { delay: 0.06 }),
        ],
    }
}
