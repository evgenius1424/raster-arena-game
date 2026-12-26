import { describeAmbience } from '../../audio/ambience'
import { cues } from '../../audio/cues'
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
    A4 = 440,
    D5 = 587,
    F5 = 698,
    A5 = 880,
    D6 = 1175

export const FOLKLORE_AMBIENCE = describeAmbience(
    'folklore',
    32,
    [8, 17],
    ['gusli-0', 'gusli-1', 'psaltery', 'balalaika', 'church-bells', 'cuckoo', 'troika'],
)

export const FOLKLORE_ROOM: RoomStyle = { seconds: 0.6, tone: 0.5, early: 0.5, level: 0.12 }

export const FOLKLORE_SOUND: Record<SoundId, SoundPreset> = {
    ...cues({ lead: 'gusli', bell: 'chime', accent: 'drum', tick: 'wood' }),
    melee: {
        ...layer('melee', 'whoosh', 0.36, 0.3),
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
        ...layer('machine', 'folklore/rattle', 0.36, 0.3),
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
        ...layer('rail', 'folklore/needle', 1.04, 0.3),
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
        ...layer('plasma', 'folklore/pluck', 0.44, 0.3),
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
        ...layer('shaftStart', 'folklore/lantern', 0.28, 0.3),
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
        ...layer('bfg', 'folklore/firebird', 1.32, 0.3),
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
    boostHum: {
        ...bed(1.5, rumble(480, 480, 0, 0.2), tone(220, 0, 0.06, { tremolo: [4, 0.4] })),
        gain: 1.4,
    },
    teleportHum: { ...bed(1.7, rumble(480, 480, 0, 0.32)), ...layer('teleportHum', 'portal', 0.3) },
    jumpPad: {
        gain: 1.4,
        voices: [drum(132, 0.16, 0.44), tone(175, 0.15, 0.24, { to: F5 })],
    },
    lavaLoop: {
        ...bed(2.4, rumble(700, 700, 0, 0.4), crack(1000, 0, 0.12)),
        ...layer('lavaLoop', 'lava', 1),
    },
    lavaSizzle: { voices: [hiss(2600, 700, 0.18, 0.36)] },
    splashIn: { voices: [thump(100, 0.11, 0.34), hiss(2700, 620, 0.22, 0.41)] },
    splashOut: { voices: [hiss(1500, 2700, 0.16, 0.34)] },
}

function bed(seconds: number, ...voices: Voice[]): SoundPreset {
    return { loop: true, voices: voices.map((v) => loopVoice(v, seconds + LOOP_FADE)) }
}

function pain(pitch: number, duration: number, level: number): SoundPreset {
    return { voices: [...grunt(pitch, 600, duration, level), thump(pitch, 0.07, level)], limit: 2 }
}
