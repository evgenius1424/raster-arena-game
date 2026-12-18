import {
    arpeggio,
    blast,
    boom,
    buzz,
    chimes,
    crack,
    grunt,
    hiss,
    loopVoice,
    metal,
    rumble,
    thump,
    tick,
    tone,
    zap,
} from '../../audio/kit'
import type { RoomStyle, SoundId, SoundPreset } from '../types'

export const FOUNDRY_ROOM: RoomStyle = { seconds: 1.3, tone: 0.32, early: 0.55, level: 0.24 }

export const FOUNDRY_SOUND: Record<SoundId, SoundPreset> = {
    melee: {
        voices: [
            hiss(500, 1400, 0.16, 0.45, { bandpass: [400, 1100], bq: 1.2, attack: 0.03 }),
            buzz(80, 0.14, 0.12, { to: 60, lowpass: 300 }),
        ],
        limit: 2,
        gain: 1.8,
    },
    meleeHit: {
        voices: [
            thump(100, 0.2, 1),
            crack(700, 0.03, 0.35, { bq: 0.8 }),
            tone(220, 0.12, 0.25, { to: 140, wave: 'triangle' }),
        ],
    },
    machine: {
        voices: [thump(120, 0.08, 0.9), zap(420, 160, 0.07, 0.35), tick(0.03, 0.25)],
        vary: 0.04,
        limit: 6,
    },
    shotgun: {
        voices: [
            boom(80, 0.35, 1),
            rumble(700, 80, 0.45, 0.7, { hold: 0.02 }),
            tone(160, 0.25, 0.35, { to: 60, wave: 'triangle' }),
            hiss(1500, 200, 0.25, 0.3, { attack: 0.003 }),
        ],
        limit: 3,
    },
    shotgunRack: {
        voices: [
            thump(260, 0.04, 0.4),
            tone(330, 0.05, 0.14, { wave: 'triangle' }),
            thump(200, 0.05, 0.45, { delay: 0.09 }),
            tone(250, 0.06, 0.14, { wave: 'triangle', delay: 0.09 }),
        ],
        limit: 2,
    },
    grenade: {
        voices: [
            thump(160, 0.12, 0.9, { snap: [2, 0.01] }),
            tone(300, 0.1, 0.25, { to: 180, wave: 'triangle' }),
            rumble(500, 100, 0.12, 0.3),
        ],
        limit: 3,
    },
    rocket: {
        voices: [
            rumble(800, 150, 0.45, 0.8, { attack: 0.01, hold: 0.05 }),
            boom(70, 0.3, 0.8),
            tone(220, 0.3, 0.25, { to: 90, wave: 'triangle' }),
            hiss(1400, 400, 0.3, 0.2, { attack: 0.01 }),
        ],
        limit: 3,
    },
    rail: {
        voices: [
            zap(900, 250, 0.35, 0.4),
            thump(110, 0.25, 0.8),
            tone(55, 0.5, 0.5, { attack: 0.005 }),
            tone(440, 0.6, 0.1, { delay: 0.02 }),
        ],
        echo: [0.09, 0.18],
        limit: 2,
    },
    railHum: {
        voices: [tone(110, 0.35, 0.18, { to: 220, attack: 0.15, tremolo: [10, 0.3] })],
        limit: 1,
    },
    plasma: {
        voices: [tone(520, 0.09, 0.38, { to: 260, fm: [1, 0.8, 0.03] }), thump(180, 0.05, 0.35)],
        vary: 0.05,
        limit: 6,
    },
    shaftStart: {
        voices: [thump(140, 0.05, 0.4), buzz(110, 0.1, 0.22, { attack: 0.01, lowpass: 500 })],
        limit: 2,
    },
    shaftLoop: {
        voices: [
            loopVoice(buzz(110, 0, 0.26, { vibrato: [7, 0.03], lowpass: 600, q: 1.5 }), 1.2),
            loopVoice(
                {
                    wave: 'noise',
                    freq: 44100,
                    color: 'pink',
                    bandpass: 900,
                    bq: 1,
                    release: 0,
                    volume: 0.12,
                    tremolo: [13, 0.6],
                },
                1.2,
            ),
            loopVoice(tone(55, 0, 0.3), 1.2),
        ],
        loop: true,
        gain: 0.6,
    },
    shaftStop: {
        voices: [buzz(110, 0.12, 0.2, { to: 60, lowpass: 400 }), thump(120, 0.05, 0.3)],
        limit: 2,
    },
    bfg: {
        voices: [
            tone(60, 0.5, 0.9, { to: 90, attack: 0.12, hold: 0.05 }),
            buzz(110, 0.3, 0.16, { to: 330, lowpass: [400, 1200], attack: 0.15 }),
            rumble(300, 1200, 0.35, 0.4, { attack: 0.15 }),
            boom(60, 0.6, 1, { delay: 0.17 }),
        ],
        echo: [0.12, 0.25],
        limit: 2,
    },
    noAmmo: {
        voices: [
            tone(180, 0.04, 0.3, { wave: 'triangle' }),
            tone(130, 0.05, 0.3, { wave: 'triangle', delay: 0.06 }),
        ],
        limit: 1,
    },
    weaponSwitch: {
        voices: [
            tone(220, 0.06, 0.18, { to: 330, wave: 'triangle' }),
            thump(180, 0.04, 0.3, { delay: 0.07 }),
        ],
        limit: 1,
    },
    ricochet: {
        voices: [zap(700, 350, 0.1, 0.16), thump(240, 0.03, 0.2)],
        vary: 0.12,
        limit: 4,
    },
    rocketFly: {
        voices: [
            loopVoice(rumble(700, 700, 0, 0.4, { tremolo: [18, 0.25] }), 1.2),
            loopVoice(buzz(80, 0, 0.16, { lowpass: 250 }), 1.2),
        ],
        loop: true,
    },
    plasmaFly: {
        voices: [
            loopVoice(tone(260, 0, 0.2, { vibrato: [9, 0.03] }), 1),
            loopVoice(tone(520, 0, 0.04), 1),
        ],
        loop: true,
    },
    bfgFly: {
        voices: [
            loopVoice(tone(70, 0, 0.4, { tremolo: [4, 0.4] }), 1.5),
            loopVoice(buzz(140, 0, 0.14, { lowpass: 500, vibrato: [3, 0.02] }), 1.5),
            loopVoice(hiss(900, 900, 0, 0.14), 1.5),
        ],
        loop: true,
        gain: 0.55,
    },
    grenadeBounce: {
        voices: [thump(200, 0.06, 0.5), tone(340, 0.06, 0.14, { wave: 'triangle' })],
        vary: 0.08,
        limit: 4,
    },
    explodeRocket: {
        voices: blast(55, 0.8),
        gain: 0.9,
        limit: 4,
    },
    explodeGrenade: {
        voices: blast(48, 0.9),
        gain: 0.9,
        limit: 4,
    },
    explodePlasma: {
        voices: [
            tone(400, 0.12, 0.3, { to: 150, fm: [1, 0.8] }),
            thump(140, 0.1, 0.5),
            hiss(900, 200, 0.08, 0.12),
        ],
        limit: 6,
    },
    explodeBfg: {
        voices: [
            ...blast(40, 1.2),
            buzz(220, 0.8, 0.16, { to: 50, lowpass: [800, 150] }),
            tone(110, 1.5, 0.15, { fm: [2, 0.4, 0.5] }),
        ],
        echo: [0.14, 0.25],
        gain: 0.9,
        limit: 2,
    },
    footstep: {
        voices: [thump(110, 0.05, 0.4), crack(700, 0.02, 0.18, { bq: 0.8 })],
        vary: 0.08,
        spread: 0.06,
        limit: 8,
    },
    jump: {
        voices: [hiss(900, 500, 0.1, 0.15, { attack: 0.01 }), tone(160, 0.07, 0.14, { to: 230 })],
        limit: 3,
    },
    land: {
        voices: [thump(85, 0.14, 0.8), crack(600, 0.03, 0.2, { bq: 0.8 })],
        limit: 3,
    },
    pain25: {
        voices: [...grunt(150, 700, 0.1, 0.3), thump(160, 0.05, 0.3)],
        limit: 2,
    },
    pain50: {
        voices: [...grunt(135, 650, 0.16, 0.34), thump(140, 0.07, 0.4)],
        limit: 2,
    },
    pain75: {
        voices: [...grunt(120, 600, 0.22, 0.38), thump(120, 0.1, 0.5), metal(500, 0.1, 0.08)],
        limit: 2,
    },
    pain100: {
        voices: [
            ...grunt(105, 560, 0.3, 0.42, { drive: 2 }),
            thump(100, 0.14, 0.6),
            metal(420, 0.14, 0.1),
        ],
        limit: 2,
    },
    death: {
        voices: [
            ...grunt(170, 620, 0.55, 0.38, { to: 60 }),
            thump(80, 0.35, 0.8),
            tone(200, 0.4, 0.12, { to: 80, wave: 'triangle', delay: 0.2 }),
        ],
        limit: 3,
    },
    gib: {
        voices: [
            boom(60, 0.5, 1),
            rumble(600, 80, 0.5, 0.6),
            {
                wave: 'noise',
                freq: 900,
                lowpass: 900,
                release: 0.3,
                volume: 0.4,
                tremolo: [30, 0.8],
            },
            thump(160, 0.06, 0.3, { delay: 0.15 }),
            thump(130, 0.06, 0.25, { delay: 0.28 }),
        ],
        limit: 3,
    },
    respawn: {
        voices: [
            tone(150, 0.4, 0.28, { to: 600, attack: 0.05, fm: [2, 0.4] }),
            rumble(300, 1500, 0.25, 0.2, { attack: 0.2 }),
            tone(660, 0.5, 0.12, { delay: 0.3 }),
        ],
        echo: [0.1, 0.22],
        limit: 2,
    },
    pickupHealth5: {
        voices: [tone(660, 0.08, 0.22), tone(880, 0.1, 0.18, { delay: 0.05 })],
    },
    pickupHealth25: {
        voices: arpeggio([392, 523], 0.06, 0.14, 0.28),
    },
    pickupHealth50: {
        voices: arpeggio([330, 440, 587], 0.06, 0.18, 0.28),
    },
    pickupMega: {
        voices: [...arpeggio([262, 330, 392, 523, 659], 0.055, 0.35, 0.22), thump(110, 0.3, 0.5)],
        echo: [0.11, 0.25],
    },
    pickupArmor: {
        voices: [tone(165, 0.2, 0.3, { to: 330, wave: 'triangle' }), thump(150, 0.08, 0.4)],
    },
    pickupArmorHeavy: {
        voices: [
            metal(220, 0.4, 0.32),
            metal(330, 0.35, 0.22, { delay: 0.08 }),
            boom(90, 0.35, 0.6),
            tone(165, 0.35, 0.22, { to: 330, attack: 0.02 }),
        ],
    },
    pickupWeapon: {
        voices: [
            thump(220, 0.05, 0.45),
            tone(300, 0.1, 0.18, { wave: 'triangle' }),
            thump(160, 0.06, 0.45, { delay: 0.1 }),
        ],
    },
    pickupPower: {
        voices: [
            buzz(110, 0.5, 0.22, {
                to: 440,
                lowpass: [400, 2000],
                attack: 0.1,
                hold: 0.2,
                glide: 0.4,
            }),
            tone(55, 0.6, 0.5, { hold: 0.3 }),
            ...chimes([440, 659, 880], 0.08, 0.6, 0.14),
        ],
        echo: [0.15, 0.3],
    },
    powerHum: {
        voices: [
            loopVoice(tone(82, 0, 0.3, { tremolo: [5, 0.3] }), 1.2),
            loopVoice(buzz(164, 0, 0.1, { lowpass: 400, vibrato: [5, 0.01] }), 1.2),
        ],
        loop: true,
        gain: 0.5,
    },
    powerFire: {
        voices: [tone(400, 0.15, 0.22, { to: 150, fm: [1, 1.2, 0.05] }), buzz(110, 0.12, 0.08)],
        limit: 3,
    },
    powerWarn: {
        voices: arpeggio([440, 440, 440], 0.15, 0.07, 0.26),
        limit: 1,
    },
    powerEnd: {
        voices: [
            tone(660, 0.5, 0.28, { to: 110 }),
            buzz(440, 0.4, 0.08, { to: 110, lowpass: [3000, 200] }),
        ],
        limit: 1,
    },
    itemRespawn: {
        voices: [tone(300, 0.2, 0.2, { to: 600, attack: 0.03 })],
    },
    itemRespawnBig: {
        voices: [
            boom(80, 0.4, 0.5),
            tone(200, 0.5, 0.22, { to: 600, attack: 0.08, fm: [2, 0.3] }),
            tone(523, 0.6, 0.14, { delay: 0.25 }),
        ],
        echo: [0.12, 0.25],
    },
    hit: {
        voices: [tone(880, 0.045, 0.3), tone(1320, 0.04, 0.1, { delay: 0.012 })],
        vary: 0.01,
        limit: 3,
    },
    kill: {
        voices: [tone(660, 0.25, 0.22), tone(990, 0.35, 0.2, { delay: 0.06 })],
        vary: 0,
        limit: 2,
    },
    matchStart: {
        voices: [
            tone(440, 0.1, 0.24, { wave: 'triangle', hold: 0.08 }),
            tone(440, 0.1, 0.24, { wave: 'triangle', hold: 0.08, delay: 0.5 }),
            tone(880, 0.3, 0.28, { wave: 'triangle', hold: 0.2, delay: 1 }),
        ],
        vary: 0,
    },
    leadTaken: {
        voices: arpeggio([523, 784, 1046], 0.07, 0.25, 0.24, { wave: 'triangle' }),
        vary: 0,
    },
    leadLost: {
        voices: arpeggio([784, 622, 466], 0.09, 0.3, 0.22, { wave: 'triangle' }),
        vary: 0,
    },
    matchEnd: {
        voices: arpeggio([880, 660, 440, 330], 0.18, 0.4, 0.24),
        echo: [0.12, 0.25],
        vary: 0,
    },
    teleportIn: {
        voices: [
            tone(150, 0.35, 0.28, { to: 700, fm: [1.5, 0.8, 0.1] }),
            rumble(300, 1500, 0.3, 0.3),
            thump(160, 0.06, 0.3, { delay: 0.3 }),
        ],
    },
    teleportOut: {
        voices: [thump(160, 0.06, 0.45), tone(700, 0.35, 0.24, { to: 150 }), boom(90, 0.25, 0.5)],
    },
    teleportHum: {
        voices: [
            loopVoice(tone(110, 0, 0.2, { tremolo: [2, 0.5] }), 1.5),
            loopVoice(tone(330, 0, 0.05, { vibrato: [4, 0.01] }), 1.5),
        ],
        loop: true,
    },
    jumpPad: {
        voices: [
            boom(90, 0.25, 0.8),
            rumble(400, 1400, 0.2, 0.35),
            tone(200, 0.2, 0.18, { to: 500 }),
        ],
    },
    lavaLoop: {
        voices: [
            loopVoice(rumble(400, 400, 0, 0.5), 2),
            loopVoice(
                {
                    wave: 'noise',
                    freq: 44100,
                    color: 'white',
                    bandpass: 700,
                    bq: 4,
                    release: 0,
                    volume: 0.18,
                    tremolo: [3.3, 0.9],
                },
                2,
            ),
            loopVoice(tone(140, 0, 0.1, { vibrato: [3.3, 0.3], tremolo: [3.3, 0.8] }), 2),
        ],
        loop: true,
    },
    lavaSizzle: {
        voices: [hiss(2500, 900, 0.5, 0.35, { tremolo: [40, 0.5] }), thump(80, 0.1, 0.4)],
    },
    splashIn: {
        voices: [
            hiss(1800, 400, 0.35, 0.5, { attack: 0.005, tremolo: [25, 0.5] }),
            thump(90, 0.15, 0.45),
            ...arpeggio([350, 450, 575], 0.05, 0.05, 0.08, { delay: 0.1, to: 700 }),
        ],
    },
    splashOut: {
        voices: [
            hiss(2000, 900, 0.2, 0.28, { tremolo: [25, 0.5] }),
            ...arpeggio([600, 750], 0.12, 0.04, 0.07, { delay: 0.15, to: 900 }),
        ],
    },
    ambience: {
        voices: [
            loopVoice(rumble(300, 300, 0, 0.4), 3),
            loopVoice(tone(50, 0, 0.14, { tremolo: [0.66, 0.3] }), 3),
            loopVoice(tone(100, 0, 0.04), 3),
            loopVoice(
                {
                    wave: 'noise',
                    freq: 44100,
                    color: 'white',
                    bandpass: 1200,
                    bq: 6,
                    release: 0,
                    volume: 0.03,
                    tremolo: [0.33, 0.8],
                },
                3,
            ),
        ],
        loop: true,
    },
    uiTick: {
        voices: [tone(600, 0.03, 0.2)],
        vary: 0,
        limit: 2,
    },
}
