import { describeAmbience } from '../../audio/ambience'
import { cues } from '../../audio/cues'
import { hit, note, run, score } from '../../audio/score'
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
    A4 = 440,
    D5 = 587,
    E5 = 659,
    A5 = 880

export const SAKURA_AMBIENCE = describeAmbience(
    'sakura',
    32,
    [7, 16],
    ['thrush-0', 'thrush-1', 'koto-0', 'koto-1', 'koto-2', 'flute', 'bamboo', 'temple-bell'],
)

export const SAKURA_ROOM: RoomStyle = { seconds: 0.7, tone: 0.42, early: 0.45, level: 0.12 }

export const SAKURA_SOUND: Record<SoundId, SoundPreset> = {
    ...cues({ lead: 'koto', bell: 'chime', accent: 'taiko', tick: 'clave' }),
    melee: {
        ...layer('melee', 'sakura/katana', 0.45, 0.3),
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
        ...layer('rail', 'sakura/yumi', 1.57, 0.3),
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
        ...layer('plasma', 'sakura/shuriken', 0.63, 0.3),
        gain: 1.3,
        voices: [hiss(2600, 900, 0.07, 0.44), metal(1320, 0.07, 0.13), thump(210, 0.05, 0.42)],
    },
    shaftStart: {
        ...layer('shaftStart', 'sakura/foxfire', 0.35, 0.3),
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
        ...layer('bfg', 'sakura/dragon', 1.53, 0.3),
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
    boostHum: {
        ...bed(1.5, rumble(460, 460, 0, 0.2), tone(220, 0, 0.06, { tremolo: [4, 0.4] })),
        gain: 1.4,
    },
    matchStart: score(
        1.01,
        hit('taiko', 0.7),
        hit('taiko', 0.55, 0.24),
        hit('taiko', 0.8, 0.48),
        note('flute', 69, 0.5, { delay: 0.5 }),
    ),
    fight: score(
        1.32,
        hit('taiko', 0.9),
        hit('clave', 0.4),
        ...[62, 69, 74].map((pitch) => note('koto', pitch, 0.4)),
        note('chime', 81, 0.3),
    ),
    leadLost: score(0.63, ...run('koto', [82, 81, 75, 74], 0.1, { fixed: true })),
    teleportHum: { ...bed(1.7, rumble(480, 480, 0, 0.32)), ...layer('teleportHum', 'portal', 0.3) },
    jumpPad: {
        gain: 1.4,
        voices: [drum(132, 0.16, 0.46), tone(E4 / 2, 0.14, 0.24, { to: E5 })],
    },
    lavaLoop: {
        ...bed(2.4, rumble(700, 700, 0, 0.4), crack(900, 0, 0.1)),
        ...layer('lavaLoop', 'lava', 1),
    },
    lavaSizzle: { voices: [hiss(2460, 710, 0.18, 0.36)] },
    splashIn: { voices: [thump(104, 0.11, 0.34), hiss(2800, 640, 0.22, 0.41)] },
    splashOut: { voices: [hiss(1540, 2700, 0.16, 0.34)] },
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

function bed(seconds: number, ...voices: Voice[]): SoundPreset {
    return { loop: true, voices: voices.map((v) => loopVoice(v, seconds + LOOP_FADE)) }
}

function pain(pitch: number, duration: number, level: number): SoundPreset {
    return { voices: [...grunt(pitch, 640, duration, level), thump(pitch, 0.07, level)], limit: 2 }
}
