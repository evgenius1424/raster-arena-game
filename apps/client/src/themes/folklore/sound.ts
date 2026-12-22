import {
    bell,
    blast,
    boom,
    buzz,
    crack,
    drum,
    grunt,
    hiss,
    loopVoice,
    metal,
    pluck,
    rumble,
    thump,
    tone,
    wood,
} from '../../audio/kit'
import { layer } from '../../audio/layers'
import type { RoomStyle, SoundId, SoundPreset, Voice } from '../types'

const LOOP_FADE = 0.02

const D4 = 294,
    F4 = 349,
    G4 = 392,
    A4 = 440,
    C5 = 523,
    D5 = 587,
    E5 = 659,
    F5 = 698,
    G5 = 784,
    A5 = 880,
    BB5 = 932,
    D6 = 1175

export const FOLKLORE_ROOM: RoomStyle = { seconds: 0.6, tone: 0.5, early: 0.5, level: 0.12 }

export const FOLKLORE_SOUND: Record<SoundId, SoundPreset> = {
    melee: {
        voices: [
            hiss(700, 2800, 0.13, 0.52, { attack: 0.025 }),
            thump(140, 0.07, 0.36),
            metal(620, 0.09, 0.05, { delay: 0.02 }),
        ],
    },
    meleeHit: {
        ...layer('meleeHit', 'strike', 0.6),
        gain: 2,
        voices: [
            thump(92, 0.12, 0.68),
            crack(1500, 0.04, 0.5),
            metal(540, 0.16, 0.16, { delay: 0.006 }),
        ],
    },
    machine: {
        ...layer('machine', 'bolt', 0.34),
        gain: 1.45,
        voices: [
            thump(158, 0.05, 0.42),
            wood(1180, 0.028, 0.34),
            wood(860, 0.03, 0.26, { delay: 0.012 }),
            crack(1800, 0.022, 0.36),
        ],
        limit: 4,
        vary: 0.05,
        spread: 0.035,
    },
    shotgun: {
        ...layer('shotgun', 'scatter', 0.8),
        gain: 1.9,
        voices: [
            boom(98, 0.2, 0.66),
            crack(1200, 0.07, 0.56),
            hiss(4600, 1100, 0.26, 0.4, { delay: 0.015 }),
            metal(420, 0.14, 0.1),
        ],
    },
    shotgunRack: {
        ...layer('shotgunRack', 'rack', 0.34),
        voices: [
            metal(700, 0.07, 0.16),
            hiss(3000, 5200, 0.09, 0.2, { delay: 0.05 }),
            metal(940, 0.06, 0.13, { delay: 0.1 }),
        ],
    },
    grenade: {
        ...layer('grenade', 'tube', 0.56),
        gain: 1.05,
        voices: [thump(104, 0.15, 0.6), wood(360, 0.08, 0.36), tone(240, 0.12, 0.2, { to: 430 })],
    },
    rocket: {
        ...layer('rocket', 'jet', 0.6),
        gain: 2.05,
        voices: [
            boom(70, 0.24, 0.54),
            hiss(800, 3000, 0.32, 0.42, { attack: 0.03 }),
            rumble(420, 1400, 0.28, 0.54, { attack: 0.02 }),
            buzz(92, 0.26, 0.2, { to: 64, attack: 0.02, vibrato: [17, 0.05] }),
        ],
    },
    rail: {
        gain: 1.15,
        voices: [
            thump(122, 0.15, 0.62),
            crack(2300, 0.035, 0.58),
            hiss(6200, 1400, 0.18, 0.34),
            metal(1760, 0.24, 0.14),
            bell(D6, 0.3, 0.13, { delay: 0.01 }),
        ],
    },
    railHum: {
        gain: 1.8,
        voices: [bell(A4, 0.16, 0.12), bell(D5, 0.18, 0.1, { delay: 0.08 })],
        limit: 1,
    },
    plasma: {
        gain: 1.3,
        voices: [
            pluck(A4, 0.09, 0.3),
            pluck(D5, 0.08, 0.16),
            thump(190, 0.05, 0.4),
            hiss(2400, 900, 0.06, 0.28),
        ],
        vary: 0.03,
    },
    shaftStart: {
        voices: [
            hiss(600, 2400, 0.13, 0.4, { attack: 0.01 }),
            tone(A5, 0.14, 0.11, { to: D5 }),
            thump(150, 0.06, 0.28),
        ],
    },
    shaftLoop: {
        ...bed(
            2,
            crack(1000, 0, 0.27, { tremolo: [11, 0.45] }),
            rumble(800, 800, 0, 0.3, { tremolo: [6, 0.35] }),
            tone(147, 0, 0.12, { vibrato: [6, 0.05] }),
            tone(440, 0, 0.04, { tremolo: [8, 0.7] }),
        ),
        gain: 1.45,
    },
    shaftStop: {
        gain: 1.35,
        voices: [hiss(1800, 380, 0.14, 0.36), tone(D5, 0.12, 0.1, { to: 294 })],
    },
    bfg: {
        gain: 1.6,
        voices: [
            boom(60, 0.3, 0.7),
            rumble(1100, 260, 0.34, 0.62),
            hiss(900, 4200, 0.3, 0.3, { attack: 0.05 }),
            ...[D5, F5, A5, D6].map((freq, i) =>
                bell(freq, 0.28, 0.1, { delay: 0.02 + i * 0.035 }),
            ),
        ],
    },
    noAmmo: { voices: [wood(780, 0.035, 0.3), wood(620, 0.035, 0.24, { delay: 0.045 })] },
    weaponSwitch: {
        voices: [hiss(1400, 3200, 0.06, 0.24), wood(840, 0.04, 0.28, { delay: 0.04 })],
    },
    ricochet: { voices: [crack(1700, 0.035, 0.32), wood(1320, 0.07, 0.14)] },
    rocketFly: {
        ...bed(1.6, crack(1200, 0, 0.17, { tremolo: [15, 0.4] }), rumble(760, 760, 0, 0.3)),
        gain: 1.5,
    },
    plasmaFly: {
        ...bed(
            1.5,
            crack(1200, 0, 0.17, { tremolo: [18, 0.6] }),
            tone(440, 0, 0.022, { tremolo: [12, 0.6] }),
        ),
        gain: 2,
    },
    bfgFly: {
        ...bed(
            2,
            rumble(620, 620, 0, 0.26, { tremolo: [4, 0.4] }),
            tone(147, 0, 0.06, { tremolo: [5, 0.5] }),
            tone(880, 0, 0.022, { tremolo: [9, 0.7] }),
        ),
        gain: 1.8,
    },
    grenadeBounce: {
        gain: 1.4,
        voices: [
            thump(230, 0.06, 0.38),
            tone(300, 0.08, 0.16, { to: 480 }),
            crack(800, 0.03, 0.18),
        ],
    },
    explodeRocket: {
        gain: 1.6,
        ...layer('explodeRocket', 'blast', 0.68),
        voices: [...blast(80, 0.25, 0.58), crack(2300, 0.09, 0.14, { bq: 2, delay: 0.08 })],
    },
    explodeGrenade: {
        gain: 1.7,
        ...layer('explodeGrenade', 'debris', 0.66),
        voices: [
            ...blast(112, 0.2, 0.54),
            wood(520, 0.07, 0.16, { delay: 0.06 }),
            wood(400, 0.08, 0.14, { delay: 0.12 }),
        ],
    },
    explodePlasma: {
        gain: 0.72,
        voices: [
            thump(164, 0.08, 0.5),
            crack(1600, 0.045, 0.4),
            pluck(D4, 0.14, 0.22),
            hiss(2300, 700, 0.1, 0.32),
        ],
    },
    explodeBfg: {
        ...layer('explodeBfg', 'quake', 0.55),
        voices: [
            ...blast(60, 0.34, 0.6),
            ...[D6, A5, F5, D5].map((freq, i) =>
                bell(freq, 0.34, 0.06, { delay: 0.05 + i * 0.06 }),
            ),
        ],
    },
    footstep: {
        ...layer('footstep', 'step', 0.2),
        gain: 0.8,
        voices: [wood(250, 0.035, 0.36), crack(760, 0.035, 0.28), thump(104, 0.045, 0.3)],
        limit: 8,
        vary: 0.1,
        spread: 0.06,
    },
    jump: { voices: [thump(138, 0.08, 0.32), hiss(600, 1800, 0.12, 0.3)] },
    land: {
        ...layer('land', 'land', 0.34),
        gain: 1.2,
        voices: [thump(82, 0.12, 0.54), wood(210, 0.07, 0.36), crack(700, 0.06, 0.28)],
    },
    pain25: pain(156, 0.11, 0.34),
    pain50: pain(139, 0.15, 0.38),
    pain75: pain(121, 0.19, 0.56),
    pain100: pain(100, 0.25, 0.7),
    death: {
        gain: 1.7,
        voices: [
            ...grunt(116, 540, 0.3, 0.48),
            drum(74, 0.24, 0.4, { delay: 0.05 }),
            hiss(1500, 400, 0.2, 0.2, { delay: 0.05 }),
        ],
    },
    gib: { gain: 1.7, voices: [...blast(105, 0.14, 0.42), hiss(2000, 700, 0.18, 0.32)] },
    respawn: { ...gusli([D4, F4, A4, D5], 0.05), gain: 1.2 },
    pickupHealth5: { ...doll([A5, D6], 0.05), gain: 0.72 },
    pickupHealth25: doll([D5, A5], 0.055),
    pickupHealth50: doll([D5, F5, A5], 0.055),
    pickupMega: { ...doll([D5, F5, A5, D6], 0.075), gain: 1.7 },
    pickupArmor: buckle(294, 1.5),
    pickupArmorHeavy: buckle(220, 2.6),
    pickupWeapon: {
        voices: [
            wood(620, 0.05, 0.3),
            metal(1180, 0.14, 0.12, { delay: 0.05 }),
            pluck(D5, 0.16, 0.22, { delay: 0.07 }),
        ],
    },
    pickupBoost: {
        gain: 1.6,
        voices: [
            ...plucks([D5, F5, G5, A5, D6], 0.05, 0.2, 0.24),
            hiss(1200, 5200, 0.32, 0.16, { attack: 0.08 }),
            bell(D6, 0.36, 0.12, { delay: 0.24 }),
        ],
        vary: 0,
    },
    boostHum: {
        ...bed(1.5, rumble(480, 480, 0, 0.2), tone(220, 0, 0.06, { tremolo: [4, 0.4] })),
        gain: 1.4,
    },
    boostFire: { voices: [drum(116, 0.12, 0.34), bell(A5, 0.12, 0.1)] },
    boostWarn: gusli([A5, F5], 0.09),
    boostEnd: { ...gusli([A5, F5, D5], 0.08), gain: 1.3 },
    itemRespawn: doll([D5, A5], 0.06),
    itemRespawnBig: { ...doll([D5, G5, A5], 0.07), gain: 1.4 },
    hit: {
        voices: [tone(G5, 0.053, 0.27), tone(1175, 0.043, 0.1, { delay: 0.014 })],
        vary: 0.01,
        limit: 3,
    },
    kill: {
        voices: [
            drum(98, 0.16, 0.3),
            ...spoons(0, 0.24),
            pluck(D5, 0.22, 0.24, { delay: 0.03 }),
            pluck(A5, 0.28, 0.24, { delay: 0.09 }),
        ],
        vary: 0,
        limit: 2,
    },
    matchStart: {
        voices: [
            drum(82, 0.3, 0.5),
            ...spoons(0.24, 0.3),
            drum(98, 0.34, 0.54, { delay: 0.48 }),
            ...horn(D4, 0.3, 0.13, 0),
            ...horn(A4, 0.46, 0.15, 0.48),
        ],
        vary: 0,
        gain: 0.62,
    },
    countdownTick: { voices: [wood(900, 0.06, 0.42), wood(1260, 0.05, 0.22)], vary: 0, gain: 0.9 },
    fight: {
        voices: [
            drum(76, 0.4, 0.62),
            ...tremolo(D5, 0.36, 0.17),
            ...tremolo(A5, 0.36, 0.13),
            ...horn(D5, 0.3, 0.1, 0),
        ],
        vary: 0,
        gain: 0.62,
    },
    clockWarn: { voices: [...spoons(0, 0.4), ...spoons(0.2, 0.4)], vary: 0 },
    readyUp: gusli([D5, A5], 0.07),
    leadTaken: { ...gusli([D5, F5, A5, D6], 0.07), gain: 1.1 },
    leadLost: gusli([BB5, A5, F5, D5], 0.09),
    matchEnd: {
        voices: [
            ...plucks([D4, A4, D5, F5, E5, C5, D5], 0.1, 0.34, 0.2),
            ...tremolo(D5, 0.5, 0.15, 0.7),
            ...tremolo(A5, 0.5, 0.12, 0.7),
            drum(74, 0.5, 0.46, { delay: 0.7 }),
        ],
        vary: 0,
        gain: 0.75,
    },
    teleportIn: gusli([D4, G4, A4, D5], 0.04),
    teleportOut: gusli([D5, A4, G4, D4], 0.04),
    teleportHum: bed(1.7, rumble(480, 480, 0, 0.32)),
    jumpPad: {
        gain: 1.4,
        voices: [drum(132, 0.16, 0.44), tone(175, 0.15, 0.24, { to: F5 })],
    },
    lavaLoop: bed(2.4, rumble(700, 700, 0, 0.4), crack(1000, 0, 0.12)),
    lavaSizzle: { voices: [hiss(2600, 700, 0.18, 0.36)] },
    splashIn: { voices: [thump(100, 0.11, 0.34), hiss(2700, 620, 0.22, 0.41)] },
    splashOut: { voices: [hiss(1500, 2700, 0.16, 0.34)] },
    ambience: bed(
        10,
        rumble(300, 300, 0, 0.13, { tremolo: [0.2, 0.45] }),
        crack(460, 0, 0.06, { bq: 1.6, tremolo: [0.3, 0.5] }),
        crack(3400, 0, 0.012, { bq: 9, tremolo: [6, 0.9] }),
    ),
    uiTick: { voices: [wood(1120, 0.03, 0.3)], vary: 0, limit: 2 },
}

function plucks(pitches: number[], gap: number, release: number, volume: number) {
    return pitches.flatMap((pitch, i) => [
        pluck(pitch, release, volume, { delay: i * gap }),
        pluck(pitch * 2, release * 0.6, volume * 0.28, { delay: i * gap + 0.006 }),
    ])
}

function gusli(pitches: number[], gap: number): SoundPreset {
    return { voices: plucks(pitches, gap, 0.22, 0.26), vary: 0 }
}

function tremolo(pitch: number, seconds: number, volume: number, delay = 0) {
    const gap = 0.062
    return Array.from({ length: Math.floor(seconds / gap) }, (_, i) =>
        pluck(pitch, 0.09, volume * (i % 2 ? 0.75 : 1), { delay: delay + i * gap }),
    )
}

function spoons(delay: number, volume: number): Voice[] {
    return [
        wood(1240, 0.04, volume, { delay }),
        wood(1060, 0.035, volume * 0.7, { delay: delay + 0.065 }),
        wood(1240, 0.04, volume * 0.9, { delay: delay + 0.11 }),
    ]
}

function doll(pitches: number[], gap: number): SoundPreset {
    return {
        voices: [
            wood(540, 0.04, 0.24),
            ...pitches.map((pitch, i) => bell(pitch, 0.2, 0.17, { delay: 0.02 + i * gap })),
            ...pitches.map((pitch, i) => wood(pitch, 0.07, 0.18, { delay: 0.02 + i * gap })),
        ],
        vary: 0,
    }
}

function horn(freq: number, seconds: number, volume: number, delay: number): Voice[] {
    return [
        buzz(freq, seconds, volume, {
            lowpass: freq * 3,
            attack: 0.04,
            vibrato: [5.5, 0.012],
            delay,
        }),
        tone(freq, seconds, volume * 0.8, { attack: 0.05, vibrato: [5.5, 0.012], delay }),
    ]
}

function bed(seconds: number, ...voices: Voice[]): SoundPreset {
    return { loop: true, voices: voices.map((v) => loopVoice(v, seconds + LOOP_FADE)) }
}

function pain(pitch: number, duration: number, level: number): SoundPreset {
    return { voices: [...grunt(pitch, 600, duration, level), thump(pitch, 0.07, level)], limit: 2 }
}

function buckle(pitch: number, gain: number): SoundPreset {
    return {
        gain,
        voices: [
            metal(pitch * 2, 0.09, 0.14),
            metal(pitch * 2.6, 0.12, 0.12, { delay: 0.05 }),
            thump(pitch * 0.5, 0.08, 0.3),
            pluck(pitch * 2, 0.16, 0.18, { delay: 0.07 }),
        ],
    }
}
