import {
    bell,
    blast,
    boom,
    buzz,
    chimes,
    crack,
    crackle,
    grunt,
    hiss,
    loopVoice,
    metal,
    rumble,
    thump,
    tone,
    zap,
} from '../../audio/kit'
import type { RoomStyle, SoundId, SoundPreset, Voice } from '../types'

export const WIZARD_ROOM: RoomStyle = { seconds: 2, tone: 0.24, early: 0.5, level: 0.3 }

export const WIZARD_SOUND: Record<SoundId, SoundPreset> = {
    melee: {
        voices: [
            hiss(700, 1800, 0.18, 0.42, { bandpass: [600, 1500], bq: 1.2, attack: 0.04 }),
            tone(150, 0.12, 0.15, { to: 110 }),
        ],
        limit: 2,
        gain: 1.8,
    },
    meleeHit: {
        voices: [thump(180, 0.12, 0.9), crack(700, 0.04, 0.3, { bq: 1.5 }), bell(330, 0.22, 0.1)],
    },
    machine: {
        voices: [zap(620, 310, 0.08, 0.3), thump(150, 0.06, 0.6), tone(1240, 0.04, 0.05)],
        vary: 0.05,
        limit: 6,
    },
    shotgun: {
        voices: [
            boom(85, 0.3, 1),
            rumble(900, 120, 0.35, 0.6),
            ...chimes([523, 659, 784], 0.015, 0.3, 0.07),
            hiss(1500, 300, 0.25, 0.25),
        ],
        limit: 3,
    },
    shotgunRack: {
        voices: [...chimes([440, 523], 0.05, 0.2, 0.08), thump(200, 0.04, 0.3)],
        limit: 2,
    },
    grenade: {
        voices: [
            thump(220, 0.1, 0.7, { snap: [2.5, 0.006] }),
            tone(330, 0.12, 0.18, { to: 200 }),
            slosh(0.12, 0.14),
        ],
        limit: 3,
    },
    rocket: {
        voices: [
            rumble(700, 200, 0.45, 0.8, { attack: 0.02, hold: 0.05 }),
            boom(80, 0.3, 0.7),
            hiss(1200, 600, 0.35, 0.25, { attack: 0.02, bandpass: 800, bq: 0.7 }),
            crackle(400, 0.3, 0.08, { highpass: 600 }),
        ],
        limit: 3,
    },
    rail: {
        voices: [
            boom(60, 0.7, 1),
            rumble(900, 70, 1.3, 0.8, { hold: 0.04 }),
            zap(600, 120, 0.3, 0.3),
            hiss(1400, 200, 0.4, 0.2),
        ],
        echo: [0.11, 0.22],
        limit: 2,
    },
    railHum: {
        voices: [tone(98, 0.35, 0.2, { to: 196, attack: 0.2, tremolo: [12, 0.4] })],
        limit: 1,
    },
    plasma: {
        voices: [tone(440, 0.12, 0.38, { to: 220, fm: [1.5, 0.6, 0.05] }), thump(200, 0.05, 0.3)],
        vary: 0.05,
        limit: 6,
    },
    shaftStart: {
        voices: [
            tone(262, 0.12, 0.18, { attack: 0.03 }),
            tone(392, 0.12, 0.12, { attack: 0.03 }),
            thump(160, 0.05, 0.3),
        ],
        limit: 2,
    },
    shaftLoop: {
        voices: [
            ...[262, 330, 392].map((f) =>
                loopVoice(tone(f, 0, 0.11, { vibrato: [5, 0.006] }), 1.5),
            ),
            loopVoice(tone(131, 0, 0.14), 1.5),
            loopVoice(
                {
                    wave: 'noise',
                    freq: 44100,
                    color: 'pink',
                    bandpass: 1200,
                    bq: 3,
                    release: 0,
                    volume: 0.06,
                    tremolo: [9, 0.5],
                },
                1.5,
            ),
        ],
        loop: true,
        gain: 0.75,
    },
    shaftStop: {
        voices: [tone(392, 0.2, 0.18, { to: 262 }), tone(262, 0.25, 0.13)],
        limit: 2,
    },
    bfg: {
        voices: [
            tone(55, 0.6, 0.9, { to: 80, attack: 0.15, hold: 0.1 }),
            buzz(110, 0.4, 0.16, { lowpass: [300, 900], q: 3, attack: 0.2, vibrato: [6, 0.05] }),
            rumble(300, 1200, 0.3, 0.3, { attack: 0.15 }),
            boom(55, 0.7, 1, { delay: 0.2 }),
            bell(233, 1, 0.1, { delay: 0.2 }),
        ],
        echo: [0.14, 0.28],
        limit: 2,
    },
    noAmmo: {
        voices: [
            hiss(900, 400, 0.1, 0.22, { tremolo: [30, 0.6] }),
            tone(260, 0.08, 0.16, { to: 150 }),
        ],
        limit: 1,
    },
    weaponSwitch: {
        voices: [hiss(500, 1200, 0.08, 0.14), bell(440, 0.15, 0.1, { delay: 0.06 })],
        limit: 1,
    },
    ricochet: {
        voices: [bell(880, 0.08, 0.1), thump(260, 0.03, 0.2)],
        vary: 0.12,
        limit: 4,
    },
    rocketFly: {
        voices: [
            loopVoice(rumble(700, 700, 0, 0.4), 1.2),
            loopVoice(hiss(900, 900, 0, 0.18, { bandpass: 900, bq: 0.8, tremolo: [11, 0.4] }), 1.2),
        ],
        loop: true,
    },
    plasmaFly: {
        voices: [
            loopVoice(tone(330, 0, 0.16, { vibrato: [7, 0.04] }), 1),
            loopVoice(tone(495, 0, 0.04, { tremolo: [7, 0.5] }), 1),
        ],
        loop: true,
    },
    bfgFly: {
        voices: [
            loopVoice(buzz(73, 0, 0.22, { lowpass: 300, vibrato: [3, 0.04] }), 1.5),
            loopVoice(tone(36.7, 0, 0.35), 1.5),
            loopVoice(hiss(400, 400, 0, 0.1, { bandpass: 400, bq: 2, tremolo: [2, 0.6] }), 1.5),
        ],
        loop: true,
        gain: 0.5,
    },
    grenadeBounce: {
        voices: [bell(440, 0.1, 0.14), thump(230, 0.05, 0.4)],
        vary: 0.08,
        limit: 4,
    },
    explodeRocket: {
        voices: [...blast(55, 0.8), crackle(300, 0.6, 0.08, { highpass: 500, delay: 0.05 })],
        gain: 0.9,
        limit: 4,
    },
    explodeGrenade: {
        voices: [...blast(50, 0.85), ...chimes([392, 330, 262], 0.03, 0.3, 0.05), slosh(0.4, 0.3)],
        gain: 0.9,
        limit: 4,
    },
    explodePlasma: {
        voices: [bell(330, 0.2, 0.16), thump(150, 0.1, 0.5), tone(440, 0.12, 0.22, { to: 160 })],
        limit: 6,
    },
    explodeBfg: {
        voices: [
            ...blast(38, 1.3),
            buzz(110, 1, 0.18, { to: 45, lowpass: [700, 120], q: 4 }),
            bell(207, 1.5, 0.12),
            bell(147, 1.5, 0.1),
        ],
        echo: [0.16, 0.28],
        gain: 0.9,
        limit: 2,
    },
    footstep: {
        voices: [thump(100, 0.05, 0.42), crack(600, 0.03, 0.2, { bq: 1.5 })],
        vary: 0.08,
        spread: 0.06,
        limit: 8,
    },
    jump: {
        voices: [hiss(600, 1200, 0.12, 0.15, { attack: 0.02 }), tone(200, 0.06, 0.1, { to: 260 })],
        limit: 3,
    },
    land: {
        voices: [thump(85, 0.14, 0.8), crack(500, 0.05, 0.25, { bq: 1.5 })],
        limit: 3,
    },
    pain25: {
        voices: [...grunt(170, 600, 0.1, 0.28), thump(170, 0.05, 0.28)],
        limit: 2,
    },
    pain50: {
        voices: [...grunt(155, 560, 0.16, 0.32), thump(150, 0.07, 0.38)],
        limit: 2,
    },
    pain75: {
        voices: [...grunt(140, 520, 0.22, 0.36), thump(130, 0.1, 0.48)],
        limit: 2,
    },
    pain100: {
        voices: [...grunt(125, 480, 0.3, 0.4, { drive: 2 }), thump(110, 0.14, 0.58)],
        limit: 2,
    },
    death: {
        voices: [
            ...grunt(160, 560, 0.6, 0.36, { to: 55 }),
            ...chimes([523, 440, 349, 294], 0.08, 0.4, 0.06),
            thump(90, 0.3, 0.7),
        ],
        limit: 3,
    },
    gib: {
        voices: [
            boom(65, 0.5, 1),
            rumble(700, 80, 0.5, 0.6),
            ...chimes([587, 698, 784], 0.03, 0.3, 0.05),
            slosh(0.3, 0.38),
        ],
        limit: 3,
    },
    respawn: {
        voices: [
            ...chimes([262, 330, 392, 523], 0.05, 0.5, 0.11),
            tone(130, 0.4, 0.2, { to: 260, attack: 0.1 }),
        ],
        echo: [0.12, 0.25],
        limit: 2,
    },
    pickupHealth5: {
        voices: [bubble(300, 0), bell(784, 0.1, 0.12, { delay: 0.03 })],
    },
    pickupHealth25: {
        voices: [bubble(280, 0), bubble(360, 0.05), ...chimes([659, 880], 0.05, 0.14, 0.11)],
    },
    pickupHealth50: {
        voices: [
            bubble(250, 0),
            bubble(330, 0.05),
            bubble(420, 0.1),
            ...chimes([523, 659, 784], 0.06, 0.2, 0.11),
        ],
    },
    pickupMega: {
        voices: [
            hiss(400, 1200, 0.4, 0.25, { bandpass: 700, bq: 0.8, attack: 0.05 }),
            ...chimes([262, 330, 392, 523, 659, 784], 0.05, 0.4, 0.11),
            boom(80, 0.4, 0.5),
        ],
        echo: [0.13, 0.28],
    },
    pickupArmor: {
        voices: [metal(220, 0.25, 0.2), bell(440, 0.35, 0.12, { delay: 0.04 })],
    },
    pickupArmorHeavy: {
        voices: [
            metal(165, 0.4, 0.24),
            bell(330, 0.5, 0.13, { delay: 0.05 }),
            bell(495, 0.5, 0.1, { delay: 0.1 }),
            boom(80, 0.35, 0.55),
        ],
    },
    pickupWeapon: {
        voices: [hiss(400, 1200, 0.15, 0.22), bell(294, 0.3, 0.16, { delay: 0.05 })],
    },
    pickupPower: {
        voices: [
            {
                wave: 'noise',
                freq: 44100,
                color: 'pink',
                lowpass: 1200,
                release: 0.3,
                volume: 0.22,
                tremolo: [40, 0.7],
            },
            ...[220, 277, 330, 440].map((f) =>
                tone(f, 0.7, 0.1, { attack: 0.12, hold: 0.15, vibrato: [5, 0.005] }),
            ),
            boom(70, 0.4, 0.55),
        ],
        echo: [0.15, 0.3],
    },
    powerHum: {
        voices: [
            loopVoice(tone(110, 0, 0.14, { tremolo: [4, 0.3] }), 1.5),
            loopVoice(tone(165, 0, 0.08, { tremolo: [4, 0.3] }), 1.5),
        ],
        loop: true,
        gain: 0.7,
    },
    powerFire: {
        voices: [bell(440, 0.2, 0.14), tone(660, 0.1, 0.1, { to: 330 })],
        limit: 3,
    },
    powerWarn: {
        voices: chimes([880, 880, 880], 0.15, 0.08, 0.16),
        limit: 1,
    },
    powerEnd: {
        voices: chimes([440, 330, 262, 220], 0.07, 0.3, 0.12),
        limit: 1,
    },
    itemRespawn: {
        voices: chimes([523, 659], 0.04, 0.2, 0.1),
    },
    itemRespawnBig: {
        voices: [
            hiss(400, 1500, 0.4, 0.18, { attack: 0.1 }),
            boom(80, 0.4, 0.45),
            ...chimes([262, 392, 523], 0.08, 0.6, 0.13),
        ],
        echo: [0.13, 0.28],
    },
    hit: {
        voices: [tone(880, 0.045, 0.3), tone(1320, 0.04, 0.1, { delay: 0.012 })],
        vary: 0.01,
        limit: 3,
    },
    kill: {
        voices: [bell(587, 0.3, 0.2), bell(880, 0.4, 0.18, { delay: 0.07 })],
        vary: 0,
        limit: 2,
    },
    matchStart: {
        voices: [
            bell(440, 0.3, 0.2),
            bell(440, 0.3, 0.2, { delay: 0.5 }),
            bell(880, 0.7, 0.24, { delay: 1 }),
        ],
        vary: 0,
    },
    leadTaken: {
        voices: chimes([330, 494, 659], 0.07, 0.4, 0.16),
        vary: 0,
    },
    leadLost: {
        voices: chimes([494, 392, 311], 0.1, 0.4, 0.15),
        vary: 0,
    },
    matchEnd: {
        voices: chimes([880, 659, 523, 440], 0.2, 0.7, 0.16),
        echo: [0.13, 0.28],
        vary: 0,
    },
    teleportIn: {
        voices: [rumble(300, 1500, 0.35, 0.3), ...chimes([392, 523, 784], 0.08, 0.3, 0.1)],
    },
    teleportOut: {
        voices: [
            ...chimes([784, 523, 392], 0.05, 0.3, 0.1),
            boom(100, 0.25, 0.45),
            hiss(1500, 400, 0.3, 0.18),
        ],
    },
    teleportHum: {
        voices: [
            loopVoice(tone(196, 0, 0.12, { tremolo: [2, 0.5] }), 2),
            loopVoice(tone(294, 0, 0.07, { tremolo: [3, 0.5] }), 2),
        ],
        loop: true,
    },
    jumpPad: {
        voices: [
            boom(90, 0.25, 0.7),
            rumble(400, 1400, 0.25, 0.3),
            bell(587, 0.3, 0.1, { delay: 0.05 }),
        ],
    },
    lavaLoop: {
        voices: [
            loopVoice(rumble(350, 350, 0, 0.5), 2),
            loopVoice(
                {
                    wave: 'noise',
                    freq: 44100,
                    color: 'white',
                    bandpass: 600,
                    bq: 4,
                    release: 0,
                    volume: 0.18,
                    tremolo: [2.5, 0.9],
                },
                2,
            ),
            loopVoice(crackle(400, 0, 0.04, { highpass: 900 }), 2),
        ],
        loop: true,
    },
    lavaSizzle: {
        voices: [hiss(2500, 900, 0.5, 0.32, { tremolo: [40, 0.5] }), thump(80, 0.1, 0.4)],
    },
    splashIn: {
        voices: [
            hiss(1800, 400, 0.35, 0.48, { attack: 0.005, tremolo: [25, 0.5] }),
            thump(90, 0.15, 0.42),
            bubble(350, 0.1),
            bubble(450, 0.16),
        ],
    },
    splashOut: {
        voices: [hiss(2000, 900, 0.2, 0.26, { tremolo: [25, 0.5] }), bubble(600, 0.15)],
    },
    ambience: {
        voices: [
            loopVoice(
                {
                    wave: 'noise',
                    freq: 44100,
                    color: 'pink',
                    bandpass: 400,
                    bq: 1.5,
                    release: 0,
                    volume: 0.28,
                    tremolo: [0.25, 0.6],
                },
                4,
            ),
            loopVoice(crackle(300, 0, 0.02, { highpass: 900 }), 4),
            loopVoice(tone(65, 0, 0.06), 4),
        ],
        loop: true,
    },
    uiTick: {
        voices: [bell(660, 0.05, 0.12)],
        vary: 0,
        limit: 2,
    },
}

function bubble(freq: number, delay: number): Voice {
    return tone(freq, 0.05, 0.14, { to: freq * 1.8, delay })
}

function slosh(release: number, volume: number): Voice {
    return {
        wave: 'noise',
        freq: 400,
        lowpass: 1000,
        release,
        volume,
        tremolo: [18, 0.7],
    }
}
