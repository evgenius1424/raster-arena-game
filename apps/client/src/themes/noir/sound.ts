import { layer } from '../../audio/layers'
import {
    arpeggio,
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
import type { RoomStyle, SoundId, SoundPreset, Voice } from '../types'

export const NOIR_ROOM: RoomStyle = { seconds: 0.48, tone: 0.44, early: 0.68, level: 0.145 }
export const NOIR_SOUND: Record<SoundId, SoundPreset> = {
    melee: {
        voices: [
            hiss(650, 2250, 0.105, 0.56, { attack: 0.025 }),
            thump(145, 0.06, 0.33),
            metal(440, 0.065, 0.09),
        ],
    },
    meleeHit: {
        ...layer('meleeHit', 'strike', 0.6),
        gain: 1.6,
        voices: [thump(103, 0.09, 0.63), crack(850, 0.04, 0.48), metal(483, 0.07, 0.16)],
    },
    machine: {
        ...layer('machine', 'bolt', 0.56),
        gain: 1.3,
        voices: [
            thump(128, 0.065, 0.49),
            crack(1450, 0.027, 0.41),
            crack(780, 0.03, 0.24, { delay: 0.034 }),
            metal(420, 0.025, 0.085, { delay: 0.038 }),
        ],
        limit: 4,
        vary: 0.045,
        spread: 0.035,
    },
    shotgun: {
        ...layer('shotgun', 'scatter', 0.8),
        gain: 1.9,
        voices: [
            boom(98, 0.19, 0.59),
            crack(1280, 0.08, 0.54),
            thump(112, 0.12, 0.43, { delay: 0.016 }),
            hiss(2850, 530, 0.115, 0.32, { delay: 0.016 }),
        ],
    },
    shotgunRack: {
        ...layer('shotgunRack', 'rack', 0.44),
        voices: [metal(338, 0.052, 0.21), crack(1150, 0.045, 0.36, { delay: 0.072 })],
    },
    grenade: {
        ...layer('grenade', 'tube', 0.62),
        gain: 1.5,
        voices: [
            thump(88, 0.14, 0.56),
            tone(335, 0.09, 0.22, { to: 174 }),
            bell(804, 0.085, 0.12, { delay: 0.035 }),
            hiss(1800, 680, 0.15, 0.25),
        ],
    },
    rocket: {
        ...layer('rocket', 'jet', 0.64),
        gain: 2.2,
        voices: [
            boom(68, 0.22, 0.52),
            crack(930, 0.065, 0.52),
            rumble(420, 1300, 0.24, 0.63, { attack: 0.025 }),
            hiss(600, 2300, 0.17, 0.3),
        ],
    },
    rail: {
        voices: [
            crack(1860, 0.048, 0.8),
            thump(116, 0.17, 0.68),
            hiss(3300, 440, 0.17, 0.41),
            metal(636, 0.13, 0.14, { delay: 0.056 }),
            crack(880, 0.066, 0.28, { delay: 0.103 }),
        ],
    },
    railHum: {
        voices: [metal(285, 0.12, 0.18), crack(1220, 0.08, 0.22, { delay: 0.086 })],
        limit: 1,
    },
    plasma: {
        voices: [
            crack(2210, 0.019, 0.54),
            bell(966, 0.064, 0.175),
            thump(216, 0.048, 0.36),
            crack(640, 0.025, 0.25, { delay: 0.038 }),
        ],
    },
    shaftStart: {
        voices: [
            crack(1870, 0.04, 0.53),
            tone(182, 0.085, 0.31, { to: 422 }),
            metal(550, 0.065, 0.15),
        ],
    },
    shaftLoop: bed(
        1.9,
        crack(1220, 0, 0.33, { tremolo: [19, 0.52] }),
        crack(680, 0, 0.35, { tremolo: [7, 0.4] }),
        tone(153, 0, 0.097, { vibrato: [6, 0.08] }),
    ),
    shaftStop: { voices: [hiss(1980, 460, 0.1, 0.38), tone(358, 0.074, 0.25, { to: 92 })] },
    bfg: {
        voices: [
            boom(64, 0.27, 0.68),
            thump(83, 0.18, 0.46, { delay: 0.062 }),
            metal(184, 0.22, 0.21),
            rumble(1170, 240, 0.29, 0.62),
            crack(860, 0.14, 0.43),
        ],
    },
    noAmmo: { voices: [metal(460, 0.045, 0.21), crack(1160, 0.03, 0.18)] },
    weaponSwitch: { voices: [crack(820, 0.065, 0.28), metal(313, 0.049, 0.18, { delay: 0.047 })] },
    ricochet: { voices: [crack(1800, 0.04, 0.34), tone(1050, 0.105, 0.13, { to: 487 })] },
    rocketFly: bed(1.6, rumble(760, 760, 0, 0.31), crack(1150, 0, 0.13)),
    plasmaFly: bed(1.3, crack(1400, 0, 0.095), tone(538, 0, 0.034, { vibrato: [4, 0.04] })),
    bfgFly: bed(1.7, rumble(550, 550, 0, 0.29), tone(92, 0, 0.086, { tremolo: [5, 0.33] })),
    grenadeBounce: {
        ...layer('grenadeBounce', 'shell', 0.29),
        voices: [bell(725, 0.105, 0.19), thump(168, 0.056, 0.27)],
    },
    explodeRocket: { ...layer('explodeRocket', 'blast', 0.54), voices: blast(79, 0.26, 0.61) },
    explodeGrenade: {
        ...layer('explodeGrenade', 'debris', 0.53),
        voices: [...blast(113, 0.19, 0.52), bell(816, 0.14, 0.11), hiss(2200, 800, 0.29, 0.3)],
    },
    explodePlasma: {
        voices: [thump(165, 0.09, 0.48), crack(1710, 0.06, 0.41), bell(645, 0.09, 0.15)],
    },
    explodeBfg: {
        ...layer('explodeBfg', 'quake', 0.55),
        voices: [...blast(59, 0.35, 0.64), metal(152, 0.22, 0.23)],
    },
    footstep: {
        ...layer('footstep', 'step', 0.36),
        voices: [
            thump(114, 0.044, 0.39),
            crack(1410, 0.034, 0.33),
            hiss(2400, 920, 0.046, 0.16, { delay: 0.019 }),
        ],
        limit: 8,
        vary: 0.08,
        spread: 0.06,
    },
    jump: { voices: [thump(136, 0.082, 0.32), hiss(640, 1700, 0.12, 0.29)] },
    land: {
        ...layer('land', 'land', 0.42),
        voices: [thump(89, 0.105, 0.49), crack(850, 0.09, 0.4), hiss(2300, 760, 0.12, 0.23)],
    },
    pain25: pain(154, 0.11, 0.31),
    pain50: pain(138, 0.15, 0.35),
    pain75: pain(119, 0.19, 0.55),
    pain100: pain(97, 0.25, 0.72),
    death: {
        voices: [...grunt(118, 552, 0.32, 0.49), boom(82, 0.19, 0.4), crack(750, 0.17, 0.29)],
    },
    gib: { voices: [...blast(105, 0.14, 0.42), crack(890, 0.13, 0.3)] },
    respawn: notes(294, 440, 587),
    pickupHealth5: { ...notes(988, 1318), gain: 0.72 },
    pickupHealth25: notes(659, 880),
    pickupHealth50: notes(523, 659, 784),
    pickupMega: { ...notes(392, 523, 659, 1046), gain: 1.24 },
    pickupArmor: { ...clasp(392), gain: 1.3 },
    pickupArmorHeavy: { ...clasp(262), gain: 2.7 },
    pickupWeapon: {
        voices: [
            crack(1120, 0.054, 0.36),
            metal(406, 0.095, 0.23, { delay: 0.048 }),
            thump(154, 0.064, 0.21),
        ],
    },
    pickupBoost: {
        gain: 2.2,
        voices: [...chimes([440, 554, 659, 880], 0.054, 0.19, 0.22), metal(328, 0.05, 0.16)],
    },
    boostHum: bed(1.5, rumble(450, 450, 0, 0.24), tone(147, 0, 0.06, { tremolo: [3, 0.4] })),
    boostFire: { voices: [thump(184, 0.082, 0.31), bell(659, 0.076, 0.14)] },
    boostWarn: notes(880, 659),
    boostEnd: notes(659, 440, 330),
    itemRespawn: notes(440, 554),
    itemRespawnBig: notes(440, 554, 740),
    hit: {
        voices: [tone(735, 0.053, 0.26), tone(1102, 0.043, 0.1, { delay: 0.014 })],
        vary: 0.01,
        limit: 3,
    },
    kill: {
        voices: [bell(880, 0.21, 0.23), bell(1318, 0.29, 0.22, { delay: 0.062 })],
        vary: 0,
        limit: 2,
    },
    matchStart: notes(294, 370, 440, 587),
    leadTaken: notes(440, 659, 880),
    leadLost: notes(587, 440, 294),
    matchEnd: notes(784, 659, 523, 392),
    countdownTick: notes(587),
    fight: notes(392, 784),
    clockWarn: notes(988, 740),
    readyUp: notes(523, 784),
    teleportIn: notes(330, 494, 659),
    teleportOut: notes(659, 494, 330),
    teleportHum: bed(1.7, rumble(480, 480, 0, 0.32)),
    jumpPad: { voices: [thump(144, 0.15, 0.43), tone(221, 0.14, 0.24, { to: 587 })] },
    lavaLoop: bed(2.4, rumble(700, 700, 0, 0.38), crack(1040, 0, 0.12)),
    lavaSizzle: { voices: [hiss(2460, 710, 0.18, 0.36)] },
    splashIn: { voices: [thump(104, 0.11, 0.34), hiss(2800, 640, 0.22, 0.41)] },
    splashOut: { voices: [hiss(1540, 2700, 0.16, 0.34)] },
    ambience: bed(
        9.73,
        rumble(270, 270, 0, 0.094, { tremolo: [0.19, 0.26] }),
        crack(960, 0, 0.073, { bq: 0.74 }),
        crack(2040, 0, 0.035, { bq: 1.6, tremolo: [0.41, 0.12] }),
        {
            wave: 'noise',
            freq: 43,
            bandpass: 1180,
            bq: 2.7,
            release: 0,
            volume: 0.085,
            vibrato: [0.73, 0.34],
        },
        {
            wave: 'noise',
            freq: 87,
            bandpass: 1790,
            bq: 2,
            release: 0,
            volume: 0.053,
            vibrato: [0.21, 0.46],
        },
    ),
    uiTick: { voices: [tone(892, 0.029, 0.21)], vary: 0, limit: 2 },
}

function bed(seconds: number, ...voices: Voice[]): SoundPreset {
    return { loop: true, voices: voices.map((v) => loopVoice(v, seconds)) }
}

function pain(pitch: number, duration: number, level: number): SoundPreset {
    return { voices: [...grunt(pitch, 590, duration, level), thump(pitch, 0.07, level)], limit: 2 }
}

function notes(...pitch: number[]): SoundPreset {
    return { voices: arpeggio(pitch, 0.054, 0.13, 0.26), vary: 0 }
}

function clasp(pitch: number): SoundPreset {
    return {
        voices: [
            metal(pitch, 0.11, 0.24),
            crack(1040, 0.052, 0.25),
            bell(pitch * 1.5, 0.14, 0.19, { delay: 0.05 }),
        ],
    }
}
