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
import { hit, low, note, run, score } from '../../audio/score'
import type { RoomStyle, SoundId, SoundPreset, Voice } from '../types'

const LOOP_FADE = 0.02

export const WEDDING_ROOM: RoomStyle = { seconds: 0.5, tone: 0.5, early: 0.4, level: 0.1 }

export const WEDDING_SOUND: Record<SoundId, SoundPreset> = {
    melee: {
        gain: 1.5,
        voices: [
            hiss(1100, 3600, 0.12, 0.5, { attack: 0.02 }),
            hiss(4600, 2000, 0.09, 0.2, { delay: 0.04 }),
            metal(1900, 0.06, 0.05, { delay: 0.02 }),
        ],
    },
    meleeHit: {
        ...layer('meleeHit', 'strike', 0.5),
        gain: 1.9,
        voices: [
            thump(110, 0.1, 0.6),
            hiss(3600, 900, 0.14, 0.44),
            hiss(2400, 700, 0.18, 0.22, { delay: 0.04 }),
        ],
    },
    machine: {
        ...layer('machine', 'bolt', 0.24),
        gain: 1.4,
        voices: [
            thump(230, 0.04, 0.44),
            tone(430, 0.05, 0.2, { to: 920 }),
            tone(610, 0.04, 0.12, { to: 1240, delay: 0.018 }),
            crack(1300, 0.02, 0.26),
        ],
        limit: 4,
        vary: 0.09,
        spread: 0.05,
    },
    shotgun: {
        ...layer('shotgun', 'scatter', 0.7),
        gain: 1.85,
        voices: [
            boom(110, 0.17, 0.6),
            hiss(5200, 1500, 0.24, 0.42, { delay: 0.01 }),
            crackle(5200, 0.3, 0.3, { delay: 0.03 }),
            crack(1300, 0.05, 0.4),
        ],
    },
    shotgunRack: {
        voices: [crackle(3800, 0.18, 0.28), hiss(2600, 4200, 0.1, 0.12, { delay: 0.05 })],
    },
    grenade: {
        ...layer('grenade', 'strike', 0.28),
        gain: 1.3,
        voices: [
            thump(150, 0.09, 0.5),
            hiss(900, 3400, 0.18, 0.34, { attack: 0.02 }),
            wood(620, 0.05, 0.26),
        ],
    },
    rocket: {
        ...layer('rocket', 'tube', 0.75),
        gain: 1.75,
        voices: [
            thump(170, 0.1, 0.74),
            crack(900, 0.035, 0.5),
            hiss(900, 3800, 0.3, 0.42, { attack: 0.02, tremolo: [46, 0.7] }),
            rumble(420, 760, 0.28, 0.44, { tremolo: [46, 0.6] }),
        ],
    },
    rail: score(
        0.95,
        hit('clave', 0.6),
        hit('drum', 0.35),
        note('piano', 86, 0.7),
        note('piano', 90, 0.6, { delay: 0.012 }),
        note('violin', 86, 0.5, { seconds: 0.7 }),
    ),
    railHum: { ...score(0.46, ...run('piano', [81, 86], 0.09)), limit: 1 },
    plasma: {
        gain: 2.2,
        voices: [
            crack(2300, 0.018, 0.42),
            wood(1180, 0.026, 0.3, { delay: 0.012 }),
            crack(1500, 0.02, 0.34, { delay: 0.055 }),
            hiss(2600, 5200, 0.08, 0.14, { delay: 0.02 }),
            thump(200, 0.04, 0.3),
        ],
        vary: 0.05,
    },
    shaftStart: {
        voices: [
            crack(2100, 0.03, 0.34),
            thump(170, 0.06, 0.34),
            crack(1800, 0.03, 0.26, { delay: 0.05 }),
        ],
    },
    shaftLoop: {
        ...bed(
            2,
            hum(100, 420, 0.42),
            hum(200, 1150, 0.16),
            crack(2400, 0, 0.12, { tremolo: [25, 0.8] }),
            crackle(3200, 0, 0.12),
        ),
        gain: 1.5,
    },
    shaftStop: { gain: 0.75, voices: [thump(140, 0.08, 0.34), hiss(1600, 500, 0.12, 0.24)] },
    bfg: {
        ...layer('bfg', 'quake', 0.4),
        gain: 1.45,
        voices: [
            boom(70, 0.3, 0.74),
            rumble(900, 240, 0.34, 0.56),
            hiss(700, 3000, 0.3, 0.3, { attack: 0.05 }),
            metal(660, 0.3, 0.1, { delay: 0.02 }),
        ],
    },
    noAmmo: score(0.3, hit('wood', 0.7), hit('wood', 0.5, 0.06)),
    weaponSwitch: {
        voices: [hiss(1800, 3600, 0.07, 0.24), wood(760, 0.04, 0.26, { delay: 0.04 })],
    },
    ricochet: { voices: [crack(1300, 0.035, 0.26), wood(900, 0.05, 0.16)] },
    rocketFly: {
        ...bed(
            1.6,
            hum(150, 480, 0.3, [40, 0.5]),
            crack(1300, 0, 0.16, { tremolo: [40, 0.8] }),
            rumble(500, 500, 0, 0.2),
        ),
        gain: 1,
    },
    plasmaFly: { ...bed(1.5, crack(900, 0, 0.2, { tremolo: [10, 0.9] })), gain: 2.5 },
    bfgFly: {
        ...bed(2, rumble(520, 520, 0, 0.32, { tremolo: [3, 0.5] }), crack(700, 0, 0.1)),
        gain: 1.7,
    },
    grenadeBounce: {
        gain: 1.15,
        voices: [thump(160, 0.07, 0.42), hiss(1300, 600, 0.05, 0.3), wood(420, 0.05, 0.2)],
    },
    explodeRocket: {
        gain: 1.55,
        ...layer('explodeRocket', 'blast', 0.66),
        voices: [
            ...blast(82, 0.24, 0.56),
            hiss(6800, 2600, 0.42, 0.2, { attack: 0.02, delay: 0.05 }),
            glass(0.06),
        ],
    },
    explodeGrenade: {
        gain: 1.65,
        ...layer('explodeGrenade', 'debris', 0.66),
        voices: [
            ...blast(108, 0.2, 0.52),
            metal(410, 0.16, 0.16, { delay: 0.05 }),
            metal(620, 0.12, 0.12, { delay: 0.12 }),
        ],
    },
    explodePlasma: {
        gain: 0.8,
        voices: [
            thump(170, 0.07, 0.46),
            hiss(2600, 700, 0.12, 0.42),
            hiss(1400, 500, 0.16, 0.2, { delay: 0.04 }),
        ],
    },
    explodeBfg: {
        ...layer('explodeBfg', 'quake', 0.55),
        voices: [
            ...blast(60, 0.34, 0.6),
            hiss(5200, 1800, 0.4, 0.22, { delay: 0.03 }),
            crackle(5200, 0.5, 0.22, { delay: 0.06 }),
            ...[0.05, 0.12, 0.2].map(glass),
        ],
    },
    footstep: {
        ...layer('footstep', 'step', 0.18),
        gain: 0.8,
        voices: [thump(120, 0.04, 0.34), crack(620, 0.04, 0.28), hiss(900, 400, 0.04, 0.16)],
        limit: 8,
        vary: 0.1,
        spread: 0.06,
    },
    jump: { voices: [thump(138, 0.08, 0.32), hiss(700, 2200, 0.13, 0.3)] },
    land: {
        ...layer('land', 'land', 0.34),
        gain: 1.2,
        voices: [thump(82, 0.12, 0.54), hiss(900, 300, 0.1, 0.3), crack(600, 0.06, 0.24)],
    },
    pain25: pain(178, 0.11, 0.34),
    pain50: pain(158, 0.15, 0.38),
    pain75: pain(136, 0.19, 0.56),
    pain100: pain(112, 0.25, 0.7),
    death: {
        gain: 1.7,
        voices: [
            ...grunt(128, 560, 0.3, 0.48),
            drum(78, 0.24, 0.4, { delay: 0.05 }),
            hiss(1500, 400, 0.2, 0.2, { delay: 0.05 }),
        ],
    },
    gib: { gain: 1.7, voices: [...blast(105, 0.14, 0.42), hiss(2000, 500, 0.24, 0.4)] },
    respawn: score(0.5, ...run('piano', [62, 66, 69, 74], 0.05)),
    pickupHealth5: score(0.4, ...run('piano', [81, 86], 0.05)),
    pickupHealth25: score(0.5, ...run('piano', [74, 81], 0.05)),
    pickupHealth50: score(0.55, ...run('piano', [69, 74, 81], 0.05)),
    pickupMega: score(
        0.72,
        ...run('piano', [62, 66, 69, 74, 81], 0.06),
        note('violin', 78, 0.4, { delay: 0.2 }),
    ),
    pickupArmor: score(0.58, hit('wood', 0.4), ...run('cello', [57, 62, 66], 0.06)),
    pickupArmorHeavy: score(
        0.9,
        low('timpani', 50, 0.5),
        ...run('cello', [50, 57, 62, 66], 0.07),
        note('horn', 57, 0.4, { seconds: 0.8 }),
    ),
    pickupWeapon: score(0.45, hit('wood', 0.5), ...run('cello', [57, 64], 0.07)),
    pickupBoost: score(
        0.75,
        ...run('violin', [69, 74, 78, 81, 86], 0.07, { seconds: 0.7 }),
        note('horn', 57, 0.45),
        hit('drum', 0.4, 0.28),
    ),
    boostHum: { ...bed(1.5, crackle(900, 0, 0.1), rumble(480, 480, 0, 0.26)), gain: 1.6 },
    boostFire: score(0.45, note('piano', 86, 0.6, { seconds: 0.3 }), hit('drum', 0.4)),
    boostWarn: score(0.65, ...run('violin', [81, 76], 0.12, { seconds: 0.3 })),
    boostEnd: score(0.7, ...run('violin', [81, 76, 71], 0.1, { seconds: 0.4 })),
    itemRespawn: score(0.5, ...run('piano', [74, 81], 0.06)),
    itemRespawnBig: score(0.55, ...run('piano', [66, 71, 76], 0.07), note('violin', 74, 0.25)),
    hit: { ...score(0.3, note('piano', 86, 0.8, { seconds: 0.14 })), limit: 3 },
    kill: score(
        0.6,
        hit('drum', 0.4),
        note('piano', 74, 0.6),
        note('piano', 78, 0.6, { delay: 0.12 }),
        note('piano', 81, 0.8, { delay: 0.24 }),
        note('cello', 50, 0.6),
        note('cello', 57, 0.5, { delay: 0.12 }),
    ),
    matchStart: score(0.44, ...riff()),
    countdownTick: score(0.5, hit('clave', 0.9)),
    fight: score(
        0.55,
        low('timpani', 41, 0.6),
        hit('granCassa', 0.3),
        ...[57, 62, 66].map((pitch) => note('trumpet', pitch, 0.4)),
        note('violin', 81, 0.4),
    ),
    clockWarn: score(0.5, hit('clave', 0.9), hit('clave', 0.9, 0.2)),
    readyUp: score(0.55, ...run('piano', [74, 81], 0.07)),
    leadTaken: score(0.62, ...run('violin', [69, 74, 78], 0.1, { seconds: 0.45 })),
    leadLost: score(0.62, ...run('cello', [66, 62, 57], 0.13)),
    matchEnd: score(
        0.36,
        ...[0, 0.14, 0.28].map((delay) =>
            note('trumpet', 62, 0.5, { fixed: true, delay, seconds: 0.16 }),
        ),
        ...[62, 66, 69].map((pitch) => note('trumpet', pitch, 0.42, { fixed: true, delay: 0.42 })),
        ...[74, 78, 81].map((pitch) => note('violin', pitch, 0.4, { fixed: true, delay: 0.42 })),
        note('horn', 57, 0.4, { fixed: true, delay: 0.42 }),
        note('timpani', 50, 0.7, { fixed: true, delay: 0.42 }),
    ),
    teleportIn: score(0.5, ...run('piano', [62, 67, 71, 76, 81], 0.035)),
    teleportOut: score(0.5, ...run('piano', [81, 76, 71, 67, 62], 0.035)),
    teleportHum: bed(1.7, rumble(480, 480, 0, 0.32)),
    jumpPad: {
        gain: 1.4,
        voices: [thump(130, 0.14, 0.46), tone(180, 0.18, 0.24, { to: 560, vibrato: [22, 0.05] })],
    },
    lavaLoop: bed(2.4, rumble(700, 700, 0, 0.4), crack(1000, 0, 0.12)),
    lavaSizzle: { voices: [hiss(2600, 700, 0.18, 0.36)] },
    splashIn: { voices: [thump(100, 0.11, 0.34), hiss(2700, 620, 0.22, 0.41)] },
    splashOut: { voices: [hiss(1500, 2700, 0.16, 0.34)] },
    ambience: bed(
        10,
        rumble(420, 420, 0, 0.12, { tremolo: [0.2, 0.85] }),
        crack(1500, 0, 0.021, { bq: 0.5, tremolo: [0.2, 0.9] }),
        crack(4300, 0, 0.012, { bq: 14, tremolo: [13, 0.9] }),
    ),
    uiTick: { ...score(0.34, hit('clave', 0.7)), limit: 2 },
}

function bed(seconds: number, ...voices: Voice[]): SoundPreset {
    return { loop: true, voices: voices.map((v) => loopVoice(v, seconds + LOOP_FADE)) }
}

function hum(
    pitch: number,
    center: number,
    volume: number,
    tremolo: [number, number] = [50, 0.3],
): Voice {
    return { wave: 'saw', freq: pitch, bandpass: center, bq: 1.6, release: 0, volume, tremolo }
}

function glass(delay: number): Voice {
    return metal(2300, 0.2, 0.05, { delay })
}

function pain(pitch: number, duration: number, level: number): SoundPreset {
    return { voices: [...grunt(pitch, 640, duration, level), thump(pitch, 0.07, level)], limit: 2 }
}

function riff() {
    const chords = [
        [0, [62, 69, 74], 0.4],
        [0.42, [62, 69, 76], 0.3],
        [0.74, [62, 69, 78], 0.4],
        [1.16, [55, 67, 74, 78], 1.2],
    ] as const
    return chords.flatMap(([delay, pitches, seconds]) => [
        hit('drum', 0.4, delay),
        ...pitches.map((pitch) => note('piano', pitch, 0.6, { fixed: true, delay, seconds })),
    ])
}
