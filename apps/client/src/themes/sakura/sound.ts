import {
    bell,
    blast,
    boom,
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

const LOOP_FADE = 0.02

const D4 = 294,
    E4 = 330,
    G4 = 392,
    A4 = 440,
    B4 = 494,
    D5 = 587,
    EB5 = 622,
    E5 = 659,
    G5 = 784,
    A5 = 880,
    BB5 = 932,
    B5 = 988,
    D6 = 1175

export const SAKURA_ROOM: RoomStyle = { seconds: 0.7, tone: 0.42, early: 0.45, level: 0.12 }

export const SAKURA_SOUND: Record<SoundId, SoundPreset> = {
    melee: {
        voices: [
            hiss(900, 4200, 0.11, 0.5, { attack: 0.02 }),
            metal(1480, 0.13, 0.08, { delay: 0.02 }),
            thump(170, 0.05, 0.26),
        ],
    },
    meleeHit: {
        ...layer('meleeHit', 'strike', 0.55),
        gain: 2.1,
        voices: [
            thump(112, 0.09, 0.6),
            crack(2100, 0.035, 0.5),
            metal(1180, 0.12, 0.12, { delay: 0.008 }),
        ],
    },
    machine: {
        ...layer('machine', 'bolt', 0.42),
        gain: 1.45,
        voices: [
            thump(150, 0.05, 0.42),
            crack(1550, 0.024, 0.44),
            hiss(3600, 1400, 0.05, 0.26),
            wood(620, 0.03, 0.2),
        ],
        limit: 4,
        vary: 0.045,
        spread: 0.035,
    },
    shotgun: {
        ...layer('shotgun', 'scatter', 0.85),
        gain: 2,
        voices: [
            boom(104, 0.2, 0.66),
            crack(1300, 0.07, 0.6),
            hiss(3200, 700, 0.2, 0.32, { delay: 0.02 }),
        ],
    },
    shotgunRack: {
        ...layer('shotgunRack', 'rack', 0.4),
        voices: [wood(540, 0.05, 0.34), wood(760, 0.045, 0.3, { delay: 0.08 })],
    },
    grenade: {
        ...layer('grenade', 'tube', 0.6),
        gain: 1.05,
        voices: [thump(94, 0.15, 0.6), wood(410, 0.07, 0.34), hiss(1500, 600, 0.13, 0.26)],
    },
    rocket: {
        ...layer('rocket', 'jet', 0.6),
        gain: 2.1,
        voices: [
            boom(76, 0.2, 0.52),
            hiss(1000, 3600, 0.3, 0.42, { attack: 0.03 }),
            rumble(500, 1500, 0.24, 0.5, { attack: 0.02 }),
            wood(480, 0.05, 0.2),
        ],
    },
    rail: {
        gain: 1.15,
        voices: [
            thump(128, 0.15, 0.64),
            crack(1900, 0.04, 0.6),
            hiss(5200, 900, 0.17, 0.36),
            pluck(D4, 0.3, 0.34),
            pluck(D5, 0.24, 0.16, { delay: 0.012 }),
        ],
    },
    railHum: {
        gain: 1.8,
        voices: [pluck(A4, 0.14, 0.14), pluck(D5, 0.16, 0.12, { delay: 0.08 })],
        limit: 1,
    },
    plasma: {
        gain: 1.3,
        voices: [hiss(2600, 900, 0.07, 0.44), metal(1320, 0.07, 0.13), thump(210, 0.05, 0.42)],
    },
    shaftStart: {
        voices: [
            hiss(700, 2600, 0.12, 0.42, { attack: 0.01 }),
            bell(A5, 0.12, 0.12),
            thump(160, 0.06, 0.28),
        ],
    },
    shaftLoop: {
        ...bed(
            2,
            crack(1200, 0, 0.28, { tremolo: [13, 0.45] }),
            rumble(900, 900, 0, 0.3, { tremolo: [7, 0.35] }),
            tone(220, 0, 0.1, { vibrato: [5, 0.04] }),
            tone(440, 0, 0.045, { tremolo: [9, 0.6] }),
        ),
        gain: 1.45,
    },
    shaftStop: { gain: 1.35, voices: [hiss(2000, 420, 0.13, 0.36), bell(D5, 0.1, 0.1)] },
    bfg: {
        gain: 1.7,
        voices: [
            boom(62, 0.3, 0.7),
            rumble(900, 220, 0.34, 0.66),
            tone(147, 0.32, 0.22, { to: 98, attack: 0.02, vibrato: [7, 0.05] }),
            bell(D5, 0.26, 0.12, { delay: 0.03 }),
            bell(A5, 0.24, 0.09, { delay: 0.08 }),
        ],
    },
    noAmmo: { voices: [wood(880, 0.035, 0.3), wood(660, 0.035, 0.22, { delay: 0.045 })] },
    weaponSwitch: {
        voices: [hiss(1600, 3800, 0.06, 0.24), wood(700, 0.04, 0.26, { delay: 0.04 })],
    },
    ricochet: { voices: [crack(1800, 0.035, 0.32), metal(1240, 0.09, 0.1)] },
    rocketFly: {
        ...bed(1.6, crack(1300, 0, 0.17, { tremolo: [15, 0.35] }), rumble(800, 800, 0, 0.28)),
        gain: 1.5,
    },
    plasmaFly: {
        ...bed(1.3, crack(1300, 0, 0.2, { tremolo: [20, 0.6] }), rumble(500, 500, 0, 0.07)),
        gain: 2,
    },
    bfgFly: {
        ...bed(
            2,
            rumble(560, 560, 0, 0.26, { tremolo: [3, 0.3] }),
            tone(147, 0, 0.07, { tremolo: [5, 0.5] }),
            tone(D5, 0, 0.03, { tremolo: [7, 0.5] }),
        ),
        gain: 1.8,
    },
    grenadeBounce: {
        gain: 1.4,
        ...layer('grenadeBounce', 'shell', 0.2),
        voices: [thump(200, 0.05, 0.32), wood(520, 0.05, 0.3), crack(1100, 0.03, 0.14)],
    },
    explodeRocket: {
        gain: 1.6,
        ...layer('explodeRocket', 'blast', 0.68),
        voices: [...blast(82, 0.25, 0.58), drum(98, 0.3, 0.3)],
    },
    explodeGrenade: {
        gain: 1.7,
        ...layer('explodeGrenade', 'debris', 0.7),
        voices: [
            ...blast(108, 0.2, 0.54),
            crack(2100, 0.06, 0.18, { bq: 3, delay: 0.06 }),
            crack(1700, 0.07, 0.16, { bq: 3, delay: 0.12 }),
        ],
    },
    explodePlasma: {
        gain: 0.7,
        voices: [
            thump(160, 0.08, 0.5),
            crack(1700, 0.045, 0.42),
            metal(980, 0.09, 0.12),
            hiss(2400, 700, 0.1, 0.34),
        ],
    },
    explodeBfg: {
        ...layer('explodeBfg', 'quake', 0.55),
        voices: [
            ...blast(60, 0.34, 0.6),
            drum(74, 0.44, 0.34, { delay: 0.03 }),
            bell(D5, 0.4, 0.09, { delay: 0.05 }),
        ],
    },
    footstep: {
        ...layer('footstep', 'step', 0.2),
        gain: 0.8,
        voices: [wood(310, 0.035, 0.36), crack(900, 0.03, 0.26), thump(108, 0.045, 0.3)],
        limit: 8,
        vary: 0.1,
        spread: 0.06,
    },
    jump: { voices: [thump(144, 0.08, 0.3), hiss(700, 2000, 0.12, 0.3)] },
    land: {
        ...layer('land', 'land', 0.34),
        gain: 1.2,
        voices: [thump(84, 0.12, 0.54), wood(240, 0.06, 0.34), crack(760, 0.06, 0.28)],
    },
    pain25: pain(164, 0.11, 0.34),
    pain50: pain(147, 0.15, 0.38),
    pain75: pain(128, 0.19, 0.56),
    pain100: pain(106, 0.25, 0.7),
    death: {
        gain: 1.7,
        voices: [
            ...grunt(122, 560, 0.3, 0.48),
            drum(78, 0.24, 0.42, { delay: 0.05 }),
            hiss(1600, 400, 0.2, 0.2, { delay: 0.05 }),
        ],
    },
    gib: { gain: 1.7, voices: [...blast(105, 0.14, 0.42), hiss(2000, 700, 0.18, 0.32)] },
    respawn: { ...koto([D4, A4, D5], 0.06), gain: 1.2 },
    pickupHealth5: { ...koto([A5, D6], 0.05), gain: 0.72 },
    pickupHealth25: koto([E5, A5], 0.055),
    pickupHealth50: koto([D5, E5, A5], 0.055),
    pickupMega: { ...koto([D5, A4, E5, A5], 0.07), gain: 1.8 },
    pickupArmor: lacing(330, 1.5),
    pickupArmorHeavy: lacing(247, 2.7),
    pickupWeapon: {
        voices: [
            hiss(1400, 4200, 0.1, 0.32, { attack: 0.02 }),
            metal(1400, 0.15, 0.13, { delay: 0.05 }),
            pluck(A4, 0.16, 0.22, { delay: 0.07 }),
        ],
    },
    pickupBoost: { ...koto([D5, E5, G5, A5, D6], 0.055), gain: 1.9 },
    boostHum: {
        ...bed(1.5, rumble(460, 460, 0, 0.2), tone(220, 0, 0.06, { tremolo: [4, 0.4] })),
        gain: 1.4,
    },
    boostFire: { voices: [drum(110, 0.12, 0.34), pluck(A4, 0.1, 0.2)] },
    boostWarn: koto([A5, E5], 0.09),
    boostEnd: { ...koto([A5, E5, D5], 0.08), gain: 1.3 },
    itemRespawn: koto([D5, A5], 0.06),
    itemRespawnBig: { ...koto([D5, G5, A5], 0.07), gain: 1.4 },
    hit: {
        voices: [tone(G5, 0.053, 0.27), tone(1175, 0.043, 0.1, { delay: 0.014 })],
        vary: 0.01,
        limit: 3,
    },
    kill: {
        voices: [
            drum(98, 0.16, 0.3),
            wood(1050, 0.06, 0.24),
            pluck(D5, 0.24, 0.24, { delay: 0.03 }),
            pluck(A5, 0.28, 0.22, { delay: 0.09 }),
        ],
        vary: 0,
        limit: 2,
    },
    matchStart: {
        voices: [
            drum(82, 0.34, 0.56),
            drum(82, 0.3, 0.44, { delay: 0.24 }),
            drum(98, 0.4, 0.6, { delay: 0.48 }),
            ...flute(A4, 0.42, 0.13, 0.5),
        ],
        vary: 0,
        gain: 0.62,
    },
    countdownTick: { voices: [wood(980, 0.07, 0.42), wood(1310, 0.05, 0.2)], vary: 0, gain: 0.9 },
    fight: {
        voices: [
            drum(76, 0.44, 0.66),
            wood(980, 0.07, 0.34),
            pluck(D5, 0.36, 0.2, { delay: 0.02 }),
            pluck(A5, 0.34, 0.16, { delay: 0.05 }),
        ],
        vary: 0,
        gain: 0.62,
    },
    clockWarn: { voices: [wood(980, 0.06, 0.4), wood(980, 0.06, 0.4, { delay: 0.13 })], vary: 0 },
    readyUp: koto([D5, A5], 0.07),
    leadTaken: { ...koto([D5, G5, A5, D6], 0.07), gain: 1.1 },
    leadLost: koto([BB5, A5, EB5, D5], 0.09),
    matchEnd: {
        voices: [
            ...plucks([D4, A4, B4, D5, E5, A5, B5], 0.085, 0.4, 0.2),
            drum(74, 0.5, 0.5, { delay: 0.6 }),
            ...flute(A5, 0.5, 0.11, 0.6),
        ],
        vary: 0,
        gain: 0.75,
    },
    teleportIn: koto([D4, G4, A4, D5], 0.04),
    teleportOut: koto([D5, A4, G4, D4], 0.04),
    teleportHum: bed(1.7, rumble(480, 480, 0, 0.32)),
    jumpPad: {
        gain: 1.4,
        voices: [drum(132, 0.16, 0.46), tone(E4 / 2, 0.14, 0.24, { to: E5 })],
    },
    lavaLoop: bed(2.4, rumble(700, 700, 0, 0.4), crack(900, 0, 0.1)),
    lavaSizzle: { voices: [hiss(2460, 710, 0.18, 0.36)] },
    splashIn: { voices: [thump(104, 0.11, 0.34), hiss(2800, 640, 0.22, 0.41)] },
    splashOut: { voices: [hiss(1540, 2700, 0.16, 0.34)] },
    ambience: bed(
        10,
        rumble(320, 320, 0, 0.12, { tremolo: [0.2, 0.4] }),
        crack(520, 0, 0.07, { bq: 1.6, tremolo: [0.3, 0.5] }),
        crack(1900, 0, 0.014, { bq: 3, tremolo: [0.1, 0.7] }),
    ),
    uiTick: { voices: [wood(1240, 0.03, 0.3)], vary: 0, limit: 2 },
}

function pluck(freq: number, release: number, volume: number, extra: Partial<Voice> = {}): Voice {
    return {
        wave: 'triangle',
        freq,
        snap: [1.04, 0.02],
        fm: [2, 1.1, release * 0.18],
        attack: 0.001,
        release,
        volume,
        ...extra,
    }
}

function plucks(pitches: number[], gap: number, release: number, volume: number) {
    return pitches.flatMap((pitch, i) => [
        pluck(pitch, release, volume, { delay: i * gap }),
        crack(2600, 0.012, volume * 0.3, { delay: i * gap }),
    ])
}

function koto(pitches: number[], gap: number): SoundPreset {
    return { voices: plucks(pitches, gap, 0.2, 0.27), vary: 0 }
}

function drum(freq: number, release: number, volume: number, extra: Partial<Voice> = {}): Voice {
    return {
        wave: 'sine',
        freq,
        snap: [1.7, 0.03],
        fm: [1.6, 0.7, 0.04],
        release,
        volume,
        ...extra,
    }
}

function wood(freq: number, release: number, volume: number, extra: Partial<Voice> = {}): Voice {
    return {
        wave: 'triangle',
        freq,
        fm: [2.7, 1.2, 0.012],
        attack: 0.0008,
        release,
        volume,
        ...extra,
    }
}

function flute(freq: number, seconds: number, volume: number, delay: number): Voice[] {
    return [
        tone(freq, seconds, volume, { attack: 0.07, vibrato: [5, 0.012], delay }),
        tone(freq * 2, seconds * 0.8, volume * 0.25, { attack: 0.08, delay }),
        crack(freq * 2, seconds * 0.7, volume * 0.5, { bq: 5, attack: 0.05, delay }),
    ]
}

function bed(seconds: number, ...voices: Voice[]): SoundPreset {
    return { loop: true, voices: voices.map((v) => loopVoice(v, seconds + LOOP_FADE)) }
}

function pain(pitch: number, duration: number, level: number): SoundPreset {
    return { voices: [...grunt(pitch, 640, duration, level), thump(pitch, 0.07, level)], limit: 2 }
}

function lacing(pitch: number, gain: number): SoundPreset {
    return {
        gain,
        voices: [
            wood(pitch, 0.06, 0.3),
            wood(pitch * 1.25, 0.05, 0.24, { delay: 0.045 }),
            metal(pitch * 3, 0.1, 0.09, { delay: 0.06 }),
            pluck(pitch * 2, 0.16, 0.2, { delay: 0.07 }),
        ],
    }
}
