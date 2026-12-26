import { describeAmbience } from '../../audio/ambience'
import {
    blast,
    boom,
    crack,
    crackle,
    drum,
    grunt,
    hiss,
    loopVoice,
    metal,
    rumble,
    thump,
    tone,
    wood,
} from '../../audio/kit'
import { layer } from '../../audio/layers'
import { hit, note, score } from '../../audio/score'
import type { RoomStyle, SoundId, SoundPreset, Voice } from '../types'

const LOOP_FADE = 0.02

export const CORAL_AMBIENCE = describeAmbience(
    'coral',
    32,
    [8, 17],
    ['whale-0', 'whale-1', 'dolphin', 'harp-0', 'harp-1', 'bubbles'],
)

export const CORAL_ROOM: RoomStyle = { seconds: 1.1, tone: 0.34, early: 0.45, level: 0.16 }

export const CORAL_SOUND: Record<SoundId, SoundPreset> = {
    melee: {
        ...layer('melee', 'whoosh', 0.36, 0.3),
        gain: 1.6,
        voices: [
            hiss(600, 2400, 0.15, 0.55, { attack: 0.03 }),
            hiss(1600, 700, 0.1, 0.24, { delay: 0.05 }),
        ],
    },
    meleeHit: {
        ...layer('meleeHit', 'strike', 0.4),
        gain: 1.9,
        voices: [thump(96, 0.12, 0.7), hiss(2200, 500, 0.13, 0.44), crack(620, 0.05, 0.4)],
    },
    machine: {
        ...layer('machine', 'coral/snap', 0.62),
        gain: 1.4,
        voices: [thump(190, 0.045, 0.5), crack(1500, 0.022, 0.4), wood(760, 0.026, 0.2)],
        limit: 4,
        vary: 0.09,
        spread: 0.05,
    },
    shotgun: {
        ...layer('shotgun', 'coral/puff', 0.42),
        gain: 1.5,
        voices: [boom(100, 0.18, 0.62), crack(1200, 0.05, 0.5), hiss(5200, 1500, 0.2, 0.34)],
    },
    shotgunRack: {
        gain: 1.5,
        voices: [hiss(2400, 5200, 0.12, 0.22, { attack: 0.03 }), metal(820, 0.06, 0.12)],
    },
    grenade: {
        ...layer('grenade', 'coral/plop', 0.42),
        gain: 1.2,
        voices: [thump(140, 0.1, 0.5), hiss(700, 2400, 0.16, 0.34, { attack: 0.02 })],
    },
    rocket: {
        ...layer('rocket', 'coral/lunge', 0.85),
        gain: 1.75,
        voices: [
            thump(150, 0.12, 0.85),
            crack(800, 0.04, 0.55),
            hiss(5200, 900, 0.3, 0.42, { attack: 0.01 }),
            rumble(700, 300, 0.24, 0.4),
        ],
    },
    rail: {
        ...layer('rail', 'coral/tusk', 0.7),
        gain: 2,
        voices: [
            thump(140, 0.13, 0.66),
            crack(2400, 0.035, 0.6),
            hiss(7000, 1600, 0.2, 0.36),
            rumble(900, 300, 0.16, 0.3),
        ],
    },
    railHum: { ...score(0.8, hit('clave', 0.4), hit('clave', 0.6, 0.09)), limit: 1 },
    plasma: {
        ...layer('plasma', 'coral/bubble', 0.4),
        gain: 1.7,
        voices: [thump(200, 0.045, 0.42), hiss(2600, 900, 0.07, 0.4), crack(900, 0.03, 0.24)],
        vary: 0.08,
    },
    shaftStart: {
        voices: [thump(170, 0.06, 0.34), hiss(500, 2600, 0.16, 0.4, { attack: 0.02 })],
    },
    shaftLoop: {
        ...bed(
            2,
            crack(1100, 0, 0.26, { tremolo: [9, 0.35] }),
            rumble(900, 900, 0, 0.32, { tremolo: [6, 0.4] }),
            crack(520, 0, 0.14, { bq: 4, tremolo: [13, 0.7] }),
            crackle(3200, 0, 0.12),
        ),
        gain: 1.45,
    },
    shaftStop: { voices: [thump(140, 0.08, 0.34), hiss(1600, 400, 0.14, 0.32)] },
    bfg: {
        ...layer('bfg', 'quake', 0.4),
        gain: 1.45,
        voices: [
            boom(66, 0.32, 0.74),
            rumble(1000, 240, 0.34, 0.6),
            hiss(700, 3600, 0.32, 0.36, { attack: 0.05 }),
            crackle(1800, 0.3, 0.24, { delay: 0.05 }),
        ],
    },
    noAmmo: score(0.3, hit('wood', 0.7), hit('wood', 0.5, 0.06)),
    weaponSwitch: {
        voices: [hiss(1400, 3400, 0.07, 0.24), wood(620, 0.04, 0.28, { delay: 0.04 })],
    },
    ricochet: { voices: [crack(1300, 0.035, 0.26), wood(760, 0.05, 0.16)] },
    rocketFly: {
        ...bed(1.6, crack(1500, 0, 0.16, { tremolo: [16, 0.4] }), rumble(700, 700, 0, 0.3)),
        gain: 1.4,
    },
    plasmaFly: { ...bed(1.5, crack(1600, 0, 0.18, { tremolo: [14, 0.8] })), gain: 1.7 },
    bfgFly: {
        ...bed(
            2,
            rumble(620, 620, 0, 0.34, { tremolo: [5, 0.4] }),
            crack(900, 0, 0.1, { tremolo: [7, 0.5] }),
            crackle(1500, 0, 0.1),
        ),
        gain: 1.7,
    },
    grenadeBounce: {
        ...layer('grenadeBounce', 'coral/plop', 0.6),
        gain: 0.9,
        voices: [thump(150, 0.07, 0.36), crack(700, 0.02, 0.14)],
    },
    explodeRocket: {
        gain: 1.6,
        ...layer('explodeRocket', 'blast', 0.68),
        voices: [...blast(80, 0.25, 0.58), hiss(3200, 900, 0.3, 0.2, { delay: 0.05 })],
    },
    explodeGrenade: {
        gain: 1.65,
        ...layer('explodeGrenade', 'debris', 0.66),
        voices: [...blast(110, 0.2, 0.54), hiss(4800, 700, 0.26, 0.24, { delay: 0.03 })],
    },
    explodePlasma: {
        ...layer('explodePlasma', 'coral/bubble', 0.2),
        gain: 0.8,
        voices: [
            thump(164, 0.08, 0.48),
            hiss(3400, 900, 0.12, 0.4),
            hiss(2200, 700, 0.18, 0.2, { delay: 0.04 }),
        ],
    },
    explodeBfg: {
        ...layer('explodeBfg', 'quake', 0.55),
        voices: [
            ...blast(58, 0.36, 0.62),
            crackle(1700, 0.4, 0.2, { delay: 0.06 }),
            hiss(1500, 260, 0.36, 0.3, { delay: 0.03 }),
        ],
    },
    footstep: {
        ...layer('footstep', 'step', 0.18),
        gain: 1,
        voices: [thump(112, 0.045, 0.34), wood(230, 0.035, 0.3), crack(700, 0.035, 0.24)],
        limit: 8,
        vary: 0.1,
        spread: 0.06,
    },
    jump: {
        ...layer('jump', 'coral/swim', 0.3),
        voices: [thump(138, 0.08, 0.32), hiss(700, 2000, 0.12, 0.3)],
        vary: 0.1,
    },
    land: {
        ...layer('land', 'land', 0.34),
        gain: 1.2,
        voices: [thump(82, 0.12, 0.54), wood(190, 0.08, 0.4), crack(600, 0.06, 0.24)],
    },
    pain25: pain(166, 0.11, 0.34),
    pain50: pain(147, 0.15, 0.38),
    pain75: pain(128, 0.19, 0.56),
    pain100: pain(106, 0.25, 0.7),
    death: {
        gain: 1.7,
        voices: [
            ...grunt(122, 550, 0.3, 0.48),
            drum(76, 0.24, 0.4, { delay: 0.05 }),
            hiss(1500, 400, 0.2, 0.2, { delay: 0.05 }),
        ],
    },
    gib: { gain: 1.7, voices: [...blast(105, 0.14, 0.42), hiss(2000, 600, 0.2, 0.36)] },
    respawn: score(0.8, hit('bubbles', 0.5), ...harp([62, 69, 74], 0.07)),
    pickupHealth5: score(0.7, ...harp([81, 86], 0.05)),
    pickupHealth25: score(0.8, ...harp([74, 81], 0.05)),
    pickupHealth50: score(0.75, ...harp([74, 78, 81], 0.05)),
    pickupMega: score(0.75, ...harp([62, 69, 74, 78, 81, 86], 0.05), hit('shimmer', 0.5, 0.2)),
    pickupArmor: score(0.9, hit('clave', 0.35), ...harp([66, 69], 0.06)),
    pickupArmorHeavy: score(
        0.85,
        hit('clave', 0.4),
        ...harp([50, 57, 62, 66], 0.06),
        hit('shimmer', 0.4, 0.2),
    ),
    pickupWeapon: score(0.8, hit('splash', 0.35), ...harp([69, 76], 0.07)),
    pickupBoost: score(
        0.7,
        ...harp([62, 66, 69, 74, 78, 81, 86], 0.045),
        note('horn', 62, 0.4, { delay: 0.3, seconds: 0.8 }),
        hit('shimmer', 0.5, 0.25),
    ),
    boostHum: { ...bed(1.5, crackle(900, 0, 0.12), rumble(480, 480, 0, 0.26)), gain: 1.6 },
    boostFire: score(0.67, hit('drum', 0.5), hit('splash', 0.4)),
    boostWarn: score(0.75, ...harp([83, 78], 0.12)),
    boostEnd: score(0.75, ...harp([83, 78, 74], 0.1), hit('sink', 0.3, 0.1)),
    itemRespawn: score(0.75, ...harp([74, 81], 0.06)),
    itemRespawnBig: score(0.8, ...harp([69, 74, 81], 0.07), hit('shimmer', 0.4)),
    hit: {
        voices: [wood(1240, 0.045, 0.34), tone(880, 0.05, 0.13)],
        vary: 0.01,
        limit: 3,
    },
    kill: {
        ...score(0.65, hit('splash', 0.7), ...harp([74, 81, 86], 0.05, 0.08)),
        limit: 2,
    },
    matchStart: score(
        0.44,
        ...harp([50, 57, 62, 66, 69, 74, 78, 81], 0.06),
        note('horn', 57, 0.7, { delay: 0.5, seconds: 0.35 }),
        note('horn', 62, 0.8, { delay: 0.8, seconds: 1.3 }),
        note('horn', 54, 0.5, { delay: 0.8, seconds: 1.3 }),
        note('timpani', 50, 0.7, { delay: 0.8 }),
        hit('splash', 0.4, 0.8),
    ),
    countdownTick: score(0.8, hit('clave', 0.4), ...harp([74], 0)),
    fight: score(
        0.46,
        note('horn', 57, 0.7, { seconds: 0.9 }),
        note('horn', 62, 0.8, { seconds: 0.9 }),
        note('timpani', 50, 0.8),
        hit('splash', 0.6),
    ),
    clockWarn: score(0.75, ...harp([81, 81], 0.24)),
    readyUp: score(0.75, ...harp([74, 81], 0.07)),
    leadTaken: score(0.7, ...harp([69, 74, 78, 81], 0.07), hit('shimmer', 0.4, 0.15)),
    leadLost: score(0.75, ...harp([74, 69, 65], 0.11), hit('sink', 0.5, 0.1)),
    matchEnd: score(
        0.44,
        ...harp([50, 57, 62, 66, 69, 74, 78, 81, 86], 0.09),
        note('horn', 54, 0.6, { delay: 0.75, seconds: 1.8 }),
        note('horn', 57, 0.6, { delay: 0.75, seconds: 1.8 }),
        note('horn', 62, 0.8, { delay: 0.75, seconds: 1.8 }),
        note('timpani', 50, 0.8, { delay: 0.75 }),
        hit('shimmer', 0.5, 0.8),
        hit('splash', 0.5, 0.75),
    ),
    teleportIn: score(0.75, hit('kelp', 0.6), ...harp([62, 69, 74, 81], 0.035)),
    teleportOut: score(0.75, hit('kelp', 0.6), ...harp([81, 74, 69, 62], 0.035)),
    teleportHum: { ...bed(1.7, rumble(480, 480, 0, 0.32)), ...layer('teleportHum', 'portal', 0.3) },
    jumpPad: {
        ...layer('jumpPad', 'coral/lunge', 0.3),
        gain: 1.4,
        voices: [thump(130, 0.14, 0.46), hiss(500, 3000, 0.2, 0.36, { attack: 0.02 })],
    },
    lavaLoop: {
        ...bed(2.4, rumble(700, 700, 0, 0.4), crack(900, 0, 0.12, { tremolo: [5, 0.6] })),
        ...layer('lavaLoop', 'lava', 1),
    },
    lavaSizzle: { voices: [hiss(2600, 700, 0.18, 0.36)] },
    splashIn: { voices: [thump(100, 0.11, 0.34), hiss(2700, 620, 0.22, 0.41)] },
    splashOut: { voices: [hiss(1500, 2700, 0.16, 0.34)] },
    uiTick: { ...score(0.34, hit('clave', 0.7)), limit: 2 },
}

function bed(seconds: number, ...voices: Voice[]): SoundPreset {
    return { loop: true, voices: voices.map((v) => loopVoice(v, seconds + LOOP_FADE)) }
}

function harp(pitches: number[], gap: number, delay = 0) {
    return pitches.map((pitch, i) => note('harp', pitch, 0.6, { delay: delay + i * gap }))
}

function pain(pitch: number, duration: number, level: number): SoundPreset {
    return { voices: [...grunt(pitch, 610, duration, level), thump(pitch, 0.07, level)], limit: 2 }
}
