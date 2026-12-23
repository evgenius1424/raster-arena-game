import {
    crack,
    drum,
    grunt,
    hiss,
    loopVoice,
    pluck,
    rumble,
    thump,
    tone,
    wood,
} from '../../audio/kit'
import { layer } from '../../audio/layers'
import type { RoomStyle, ScoreNote, SoundId, SoundPreset, Voice } from '../types'
import { FORTISSIMO_HARMONY } from './harmony'

type Extra = Partial<ScoreNote>

const LOOP_FADE = 0.02
const THEREMIN = 74
const D5 = 587

const SCALE = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]
const MELODY = [2, 3, 4, 3, 5, 4, 2, 1, 3, 2, 0, 1]
const METRONOME = [0, 0.2, 0.4, 0.55, 0.7, 0.78]
const PULSE = [0, 2, 5, 7]

export const FORTISSIMO_ROOM: RoomStyle = { seconds: 1.4, tone: 0.5, early: 0.5, level: 0.2 }

export const FORTISSIMO_SOUND: Record<SoundId, SoundPreset> = {
    melee: score(0.5, hit('wood', 0.5), low('cello', 38, 0.7)),
    meleeHit: score(0.95, hit('drum', 0.7), hit('wood', 0.7), low('cello', 38, 0.8)),
    machine: { ...score(0.46, note('cello', 50, 0.9, { tune: SCALE })), limit: 5 },
    shotgun: score(
        0.95,
        hit('drum', 0.6),
        ...[46, 53, 58, 65].map((pitch, i) => note('trumpet', pitch, 0.4, { delay: i * 0.006 })),
    ),
    shotgunRack: score(0.36, hit('wood', 0.7), hit('clave', 0.5, 0.09)),
    grenade: score(0.75, ...METRONOME.map((at, i) => hit('clave', 0.45 + i * 0.08, at))),
    rocket: score(0.88, low('tuba', 38, 0.95, { seconds: 0.8 })),
    rail: score(
        0.76,
        hit('drum', 0.3),
        note('violin', 74, 0.85, { tune: MELODY }),
        note('violin', 62, 0.45, { tune: MELODY }),
    ),
    railHum: {
        ...score(0.3, note('cello', 69, 0.6), note('cello', 74, 0.6, { delay: 0.1 })),
        limit: 1,
    },
    plasma: { ...score(0.6, note('accordion', 62, 0.8, { tune: SCALE, seconds: 0.36 })), limit: 6 },
    shaftStart: {
        voices: [
            tone(D5 * 0.84, 0.16, 0.2, { to: D5, attack: 0.02 }),
            hiss(700, 1800, 0.08, 0.14, { attack: 0.01 }),
        ],
        tuned: THEREMIN,
    },
    shaftLoop: {
        ...bed(
            2,
            tone(D5, 0, 0.14, { vibrato: [6, 0.011] }),
            tone(D5 * 2, 0, 0.035, { vibrato: [6, 0.011] }),
            tone(D5 / 2, 0, 0.035, { vibrato: [6, 0.011] }),
        ),
        tuned: THEREMIN,
    },
    shaftStop: { voices: [tone(D5, 0.16, 0.2, { to: D5 / 2 })], tuned: THEREMIN },
    bfg: score(
        0.9,
        hit('granCassa', 0.8),
        low('timpani', 41, 0.7),
        low('tuba', 38, 0.7),
        ...[53, 58, 62].map((pitch) => note('trumpet', pitch, 0.32)),
        note('horn', 57, 0.4),
        note('violin', 74, 0.4),
        note('violin', 81, 0.35),
    ),
    noAmmo: score(0.3, hit('wood', 0.7), hit('wood', 0.5, 0.06)),
    weaponSwitch: score(0.28, hit('wood', 0.7), hit('clave', 0.4, 0.05)),
    ricochet: { voices: [crack(1500, 0.03, 0.26), wood(1175, 0.06, 0.14)] },
    rocketFly: { ...bed(1.6, crack(1000, 0, 0.12), rumble(640, 640, 0, 0.3)), gain: 1.4 },
    plasmaFly: { ...bed(1.5, crack(1100, 0, 0.14, { tremolo: [12, 0.5] })), gain: 2.4 },
    bfgFly: {
        ...bed(2, rumble(520, 520, 0, 0.3, { tremolo: [4, 0.4] }), crack(700, 0, 0.1)),
        gain: 1.7,
    },
    grenadeBounce: score(0.7, hit('clave', 0.8), hit('wood', 0.5, 0.03)),
    explodeRocket: score(1.1, low('timpani', 41, 0.85), hit('drum', 0.8), hit('granCassa', 0.35)),
    explodeGrenade: score(
        1.1,
        low('timpani', 50, 0.75),
        hit('drum', 0.85),
        hit('granCassa', 0.3),
        hit('clave', 0.35, 0.07),
        hit('wood', 0.3, 0.13),
    ),
    explodePlasma: score(0.6, hit('wood', 0.6), note('cello', 50, 0.6, { seconds: 0.2 })),
    explodeBfg: score(
        0.8,
        hit('granCassa', 1),
        low('timpani', 41, 0.9),
        low('tuba', 34, 0.5),
        note('horn', 53, 0.35),
    ),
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
    gib: score(1.2, hit('granCassa', 0.6), low('tuba', 34, 0.6, { seconds: 0.4 })),
    respawn: score(0.5, ...run('piano', [62, 66, 69, 74], 0.05)),
    pickupHealth5: score(0.4, ...run('piano', [74, 81], 0.05)),
    pickupHealth25: score(0.5, ...run('piano', [69, 76], 0.05)),
    pickupHealth50: score(0.55, ...run('piano', [66, 71, 76], 0.05)),
    pickupMega: score(
        0.72,
        ...run('piano', [62, 66, 71, 75, 79], 0.06),
        note('violin', 78, 0.4, { delay: 0.2 }),
    ),
    pickupArmor: score(0.7, hit('drum', 0.3), note('horn', 53, 0.6, { seconds: 0.45 })),
    pickupArmorHeavy: score(
        0.95,
        low('timpani', 50, 0.5),
        note('horn', 53, 0.55, { seconds: 0.8 }),
        note('horn', 60, 0.55, { delay: 0.1, seconds: 0.8 }),
    ),
    pickupWeapon: score(0.36, hit('wood', 0.5), ...run('cello', [57, 62], 0.07)),
    pickupBoost: score(
        0.75,
        hit('drum', 0.5),
        ...run('violin', [66, 71, 75, 80], 0.07, { seconds: 0.7 }),
        note('horn', 57, 0.45),
    ),
    boostHum: { ...bed(1.5, rumble(480, 480, 0, 0.3)), gain: 1.6 },
    boostFire: score(0.5, note('trumpet', 70, 0.6, { seconds: 0.18 }), hit('drum', 0.4)),
    boostWarn: score(0.65, ...run('violin', [79, 74], 0.12, { seconds: 0.3 })),
    boostEnd: score(0.7, ...run('violin', [79, 74, 69], 0.1, { seconds: 0.4 })),
    itemRespawn: score(0.5, ...run('piano', [74, 78], 0.06)),
    itemRespawnBig: score(0.55, ...run('piano', [66, 71, 75], 0.07), note('horn', 58, 0.3)),
    hit: { ...score(0.29, note('piano', 81, 0.8, { seconds: 0.16 })), limit: 3 },
    kill: score(
        0.75,
        note('horn', 57, 0.55, { seconds: 0.32 }),
        note('horn', 64, 0.65, { delay: 0.18, seconds: 0.8 }),
    ),
    matchStart: score(
        0.48,
        low('timpani', 41, 0.6),
        low('timpani', 41, 0.4, { delay: 0.24 }),
        low('timpani', 41, 0.8, { delay: 0.48 }),
        ...[53, 58, 64].map((pitch) => note('horn', pitch, 0.4, { delay: 0.48 })),
        note('violin', 76, 0.4, { delay: 0.48 }),
    ),
    countdownTick: score(0.5, hit('clave', 0.9)),
    fight: score(
        0.52,
        hit('granCassa', 0.5),
        low('timpani', 41, 0.7),
        ...[53, 58, 65, 70].map((pitch) => note('trumpet', pitch, 0.36)),
        note('violin', 81, 0.4),
    ),
    clockWarn: score(0.5, hit('clave', 0.9), hit('clave', 0.9, 0.2)),
    readyUp: score(0.55, ...run('piano', [74, 81], 0.07)),
    leadTaken: score(0.62, ...run('trumpet', [58, 62, 66], 0.1, { seconds: 0.4 })),
    leadLost: score(0.6, ...run('trumpet', [65, 61, 56], 0.13, { seconds: 0.4 })),
    matchEnd: score(
        0.42,
        ...run('violin', [69, 74, 78, 81], 0.14, { seconds: 0.8 }),
        low('timpani', 41, 0.8, { delay: 0.56 }),
        hit('granCassa', 0.4, 0.56),
        ...[53, 57, 62, 65].map((pitch) => note('horn', pitch, 0.4, { delay: 0.56 })),
        low('tuba', 38, 0.5, { delay: 0.56 }),
    ),
    teleportIn: score(0.5, ...run('piano', [62, 67, 71, 76, 81], 0.035)),
    teleportOut: score(0.5, ...run('piano', [81, 76, 71, 67, 62], 0.035)),
    teleportHum: bed(1.7, rumble(480, 480, 0, 0.32)),
    jumpPad: score(0.9, low('timpani', 50, 0.8), note('cello', 62, 0.4, { delay: 0.04 })),
    lavaLoop: bed(2.4, rumble(700, 700, 0, 0.4), crack(1000, 0, 0.12)),
    lavaSizzle: { voices: [hiss(2600, 700, 0.18, 0.36)] },
    splashIn: { voices: [thump(100, 0.11, 0.34), hiss(2700, 620, 0.22, 0.41)] },
    splashOut: { voices: [hiss(1500, 2700, 0.16, 0.34)] },
    ambience: {
        ...bed(10, rumble(300, 300, 0, 0.13, { tremolo: [0.2, 0.45] })),
        score: pulse(),
        gain: 0.27,
    },
    uiTick: { ...score(0.34, hit('clave', 0.7)), limit: 2 },
}

function score(gain: number, ...notes: ScoreNote[]): SoundPreset {
    return { voices: notes.map(sketch), score: notes, gain, vary: 0 }
}

function note(instrument: string, pitch: number, gain: number, extra: Extra = {}): ScoreNote {
    return { instrument, pitch, gain, ...extra }
}

function low(instrument: string, pitch: number, gain: number, extra: Extra = {}): ScoreNote {
    return note(instrument, pitch, gain, { root: true, ...extra })
}

function hit(instrument: string, gain: number, delay = 0): ScoreNote {
    return { instrument, gain, delay }
}

function run(instrument: string, pitches: number[], gap: number, extra: Extra = {}) {
    return pitches.map((pitch, i) => note(instrument, pitch, 0.6, { delay: i * gap, ...extra }))
}

function pulse() {
    const { chords, barSeconds } = FORTISSIMO_HARMONY
    return chords.flatMap((_, bar) => {
        const at = (beat: number) => (bar + beat / 8) * barSeconds
        return [
            low('timpani', 41, 0.3, { delay: at(0) }),
            ...PULSE.map((beat) => low('cello', 38, beat ? 0.3 : 0.5, { delay: at(beat) })),
            ...[50, 53, 57].map((pitch) => note('horn', pitch, 0.2, { delay: at(0) })),
        ]
    })
}

function sketch({ pitch, gain, delay = 0 }: ScoreNote): Voice {
    if (pitch === undefined) return wood(900, 0.05, gain * 0.5, { delay })
    return pluck(440 * 2 ** ((pitch - 69) / 12), 0.22, gain * 0.5, { delay })
}

function bed(seconds: number, ...voices: Voice[]): SoundPreset {
    return { loop: true, voices: voices.map((v) => loopVoice(v, seconds + LOOP_FADE)) }
}

function pain(pitch: number, duration: number, level: number): SoundPreset {
    return { voices: [...grunt(pitch, 600, duration, level), thump(pitch, 0.07, level)], limit: 2 }
}
