import { layer } from '../../audio/layers'
import {
    arpeggio,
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
} from '../../audio/kit'
import type { RoomStyle, SoundId, SoundPreset } from '../types'

export const FOUNDRY_ROOM: RoomStyle = { seconds: 1.3, tone: 0.32, early: 0.55, level: 0.24 }

export const FOUNDRY_SOUND: Record<SoundId, SoundPreset> = {
    melee: {
        voices: [
            hiss(900, 2600, 0.16, 0.45, { bandpass: [800, 2200], bq: 1.5, attack: 0.03 }),
            buzz(90, 0.14, 0.14, { to: 70, lowpass: 400 }),
        ],
        limit: 2,
        gain: 1.8,
    },
    meleeHit: {
        ...layer('meleeHit', 'strike', 0.5),
        voices: [
            crack(2400, 0.03, 0.6),
            thump(110, 0.18, 0.9),
            metal(380, 0.25, 0.3),
            crackle(1800, 0.06, 0.15),
        ],
    },
    machine: {
        ...layer('machine', 'bolt', 0.64),
        voices: [
            crack(2100, 0.032, 0.52),
            thump(133, 0.085, 0.58),
            hiss(4200, 950, 0.09, 0.22),
            metal(1900, 0.04, 0.08),
        ],
        vary: 0.04,
        limit: 6,
    },
    shotgun: {
        ...layer('shotgun', 'scatter', 0.8),
        voices: [
            crack(1800, 0.05, 1, { bq: 0.8 }),
            boom(90, 0.35, 1),
            hiss(5000, 300, 0.4, 0.7, { hold: 0.02, drive: 1.5 }),
            rumble(800, 100, 0.5, 0.6),
        ],
        limit: 3,
    },
    shotgunRack: {
        ...layer('shotgunRack', 'rack', 0.48),
        voices: [
            crack(3500, 0.015, 0.5),
            metal(1200, 0.05, 0.18),
            crack(2600, 0.02, 0.55, { delay: 0.09 }),
            metal(900, 0.06, 0.18, { delay: 0.09 }),
        ],
        limit: 2,
    },
    grenade: {
        ...layer('grenade', 'tube', 0.62),
        voices: [
            thump(220, 0.09, 0.8, { snap: [2, 0.01] }),
            crack(900, 0.06, 0.45),
            metal(600, 0.05, 0.14, { delay: 0.07 }),
        ],
        limit: 3,
    },
    rocket: {
        ...layer('rocket', 'jet', 0.64),
        voices: [
            crack(1200, 0.04, 0.6),
            hiss(3500, 600, 0.45, 0.65, { attack: 0.01, hold: 0.05 }),
            boom(75, 0.3, 0.8),
            buzz(140, 0.3, 0.12, { to: 90, lowpass: 600 }),
        ],
        limit: 3,
    },
    rail: {
        voices: [
            tone(750, 0.04, 0.11, { to: 1500 }),
            crack(4500, 0.02, 0.9, { delay: 0.02 }),
            thump(120, 0.2, 0.7, { delay: 0.02 }),
            bell(740, 0.58, 0.15, { delay: 0.02 }),
            hiss(9000, 1200, 0.35, 0.28, { highpass: 2000, delay: 0.02 }),
        ],
        echo: [0.09, 0.22],
        limit: 2,
    },
    railHum: {
        voices: [tone(220, 0.35, 0.2, { to: 440, attack: 0.15, tremolo: [14, 0.4] })],
        limit: 1,
    },
    plasma: {
        voices: [
            tone(760, 0.1, 0.32, { to: 240, fm: [2, 1.5, 0.03] }),
            crack(5000, 0.015, 0.28),
            thump(200, 0.05, 0.3),
        ],
        vary: 0.05,
        limit: 6,
    },
    shaftStart: {
        voices: [crack(3000, 0.03, 0.5), buzz(110, 0.1, 0.25, { attack: 0.01 })],
        limit: 2,
    },
    shaftLoop: {
        voices: [
            loopVoice(buzz(110, 0, 0.26, { vibrato: [7, 0.03], lowpass: 900, q: 2 }), 1.2),
            loopVoice(
                {
                    wave: 'noise',
                    freq: 3000,
                    bandpass: 1450,
                    bq: 1,
                    release: 0,
                    volume: 0.16,
                    tremolo: [13, 0.6],
                },
                1.2,
            ),
            loopVoice(tone(55, 0, 0.25), 1.2),
        ],
        loop: true,
        gain: 0.6,
    },
    shaftStop: {
        voices: [buzz(110, 0.12, 0.22, { to: 60 }), crack(2000, 0.02, 0.28)],
        limit: 2,
    },
    bfg: {
        voices: [
            tone(60, 0.5, 0.9, { to: 90, attack: 0.12, hold: 0.05 }),
            buzz(200, 0.3, 0.18, { to: 900, lowpass: [600, 3000], attack: 0.15 }),
            hiss(1500, 6000, 0.35, 0.32, { attack: 0.15 }),
            boom(70, 0.5, 0.9, { delay: 0.17 }),
        ],
        echo: [0.12, 0.25],
        limit: 2,
    },
    noAmmo: {
        voices: [
            crack(3000, 0.012, 0.5),
            metal(800, 0.03, 0.12),
            crack(2200, 0.012, 0.45, { delay: 0.06 }),
        ],
        limit: 1,
    },
    weaponSwitch: {
        voices: [
            buzz(300, 0.08, 0.12, { to: 420, lowpass: 1200 }),
            crack(3000, 0.015, 0.32, { delay: 0.08 }),
        ],
        limit: 1,
    },
    ricochet: {
        voices: [tone(1420, 0.09, 0.08, { to: 640, fm: [1.7, 0.6] }), crack(4000, 0.01, 0.28)],
        vary: 0.12,
        limit: 4,
    },
    rocketFly: {
        voices: [
            loopVoice(hiss(1800, 1800, 0, 0.32, { tremolo: [18, 0.3] }), 1.2),
            loopVoice(buzz(95, 0, 0.18, { lowpass: 300 }), 1.2),
        ],
        loop: true,
    },
    plasmaFly: {
        voices: [
            loopVoice(tone(520, 0, 0.18, { vibrato: [9, 0.03] }), 1),
            loopVoice(tone(1040, 0, 0.05), 1),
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
        ...layer('grenadeBounce', 'shell', 0.4),
        voices: [metal(700, 0.08, 0.36), crack(2500, 0.015, 0.36), thump(180, 0.05, 0.3)],
        vary: 0.08,
        limit: 4,
    },
    explodeRocket: {
        ...layer('explodeRocket', 'blast', 0.58),
        voices: blast(55, 0.8),
        gain: 0.9,
        limit: 4,
    },
    explodeGrenade: {
        ...layer('explodeGrenade', 'debris', 0.6),
        voices: blast(48, 0.9),
        gain: 0.9,
        limit: 4,
    },
    explodePlasma: {
        voices: [
            crack(4000, 0.02, 0.32),
            tone(680, 0.1, 0.21, { to: 300, fm: [2, 1] }),
            hiss(8000, 2000, 0.08, 0.18),
        ],
        limit: 6,
    },
    explodeBfg: {
        ...layer('explodeBfg', 'quake', 0.65),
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
        ...layer('footstep', 'step', 0.36),
        voices: [crack(1800, 0.025, 0.32), thump(120, 0.04, 0.32), metal(1100, 0.05, 0.07)],
        vary: 0.08,
        spread: 0.06,
        limit: 8,
    },
    jump: {
        voices: [hiss(2000, 800, 0.1, 0.18, { attack: 0.01 }), tone(180, 0.07, 0.14, { to: 260 })],
        limit: 3,
    },
    land: {
        ...layer('land', 'land', 0.42),
        voices: [thump(90, 0.12, 0.7), crack(1200, 0.03, 0.32), metal(400, 0.08, 0.1)],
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
            thump(90, 0.3, 0.7),
            metal(300, 0.4, 0.14, { delay: 0.2 }),
            crack(1500, 0.04, 0.3, { delay: 0.25 }),
        ],
        limit: 3,
    },
    gib: {
        voices: [
            crack(600, 0.1, 1, { bq: 0.7, drive: 2 }),
            boom(70, 0.4, 0.9),
            {
                wave: 'noise',
                freq: 900,
                lowpass: 1500,
                release: 0.3,
                volume: 0.45,
                tremolo: [30, 0.8],
            },
            metal(500, 0.1, 0.15, { delay: 0.15 }),
            metal(800, 0.1, 0.12, { delay: 0.28 }),
            metal(650, 0.1, 0.1, { delay: 0.4 }),
        ],
        limit: 3,
    },
    respawn: {
        voices: [
            tone(200, 0.4, 0.28, { to: 1600, attack: 0.05, fm: [2, 0.5] }),
            hiss(1000, 8000, 0.2, 0.16, { attack: 0.2 }),
            bell(1568, 0.5, 0.14, { delay: 0.3 }),
        ],
        echo: [0.1, 0.22],
        limit: 2,
    },
    pickupHealth5: {
        voices: [tone(1320, 0.08, 0.22), tone(1760, 0.1, 0.18, { delay: 0.05 })],
    },
    pickupHealth25: {
        voices: arpeggio([784, 1046], 0.06, 0.14, 0.28),
    },
    pickupHealth50: {
        voices: arpeggio([659, 880, 1175], 0.06, 0.18, 0.28),
    },
    pickupMega: {
        voices: [
            ...arpeggio([523, 659, 784, 1046, 1318], 0.055, 0.35, 0.22),
            thump(110, 0.3, 0.5),
            hiss(4000, 9000, 0.4, 0.08, { attack: 0.1 }),
        ],
        echo: [0.11, 0.25],
    },
    pickupArmor: {
        voices: [metal(330, 0.25, 0.28), tone(220, 0.2, 0.22, { to: 440 }), crack(2500, 0.02, 0.3)],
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
            crack(2800, 0.02, 0.5),
            metal(600, 0.12, 0.22),
            crack(2000, 0.02, 0.45, { delay: 0.1 }),
            thump(150, 0.05, 0.3, { delay: 0.1 }),
        ],
    },
    pickupBoost: {
        voices: [
            buzz(110, 0.5, 0.22, {
                to: 880,
                lowpass: [400, 5000],
                attack: 0.1,
                hold: 0.2,
                glide: 0.4,
            }),
            tone(55, 0.6, 0.5, { hold: 0.3 }),
            ...chimes([880, 1318, 1760], 0.08, 0.6, 0.14),
        ],
        echo: [0.15, 0.3],
    },
    boostHum: {
        voices: [
            loopVoice(tone(82, 0, 0.3, { tremolo: [5, 0.3] }), 1.2),
            loopVoice(buzz(164, 0, 0.1, { lowpass: 400, vibrato: [5, 0.01] }), 1.2),
        ],
        loop: true,
        gain: 0.5,
    },
    boostFire: {
        voices: [tone(1200, 0.15, 0.22, { to: 300, fm: [2, 2, 0.05] }), buzz(220, 0.12, 0.1)],
        limit: 3,
    },
    boostWarn: {
        voices: arpeggio([880, 880, 880], 0.15, 0.07, 0.28),
        limit: 1,
    },
    boostEnd: {
        voices: [
            tone(660, 0.5, 0.28, { to: 110 }),
            buzz(440, 0.4, 0.08, { to: 110, lowpass: [3000, 200] }),
        ],
        limit: 1,
    },
    itemRespawn: {
        voices: [
            tone(600, 0.2, 0.18, { to: 1200, attack: 0.03 }),
            hiss(2000, 6000, 0.1, 0.08, { attack: 0.05 }),
        ],
    },
    itemRespawnBig: {
        voices: [
            boom(80, 0.4, 0.5),
            tone(300, 0.5, 0.22, { to: 1200, attack: 0.08, fm: [2, 0.4] }),
            bell(1046, 0.8, 0.18, { delay: 0.25 }),
        ],
        echo: [0.12, 0.25],
    },
    hit: {
        voices: [tone(780, 0.055, 0.25), tone(1170, 0.04, 0.09, { delay: 0.012 })],
        vary: 0.01,
        limit: 3,
    },
    kill: {
        voices: [bell(988, 0.25, 0.22), bell(1480, 0.35, 0.22, { delay: 0.06 })],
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
    countdownTick: {
        voices: [tone(440, 0.12, 0.24, { wave: 'triangle', hold: 0.08 })],
        vary: 0,
    },
    fight: {
        voices: [
            tone(880, 0.35, 0.26, { wave: 'triangle', hold: 0.2 }),
            tone(1320, 0.3, 0.14, { wave: 'triangle', hold: 0.15 }),
        ],
        echo: [0.1, 0.2],
        vary: 0,
    },
    clockWarn: {
        voices: arpeggio([660, 660], 0.12, 0.12, 0.2, { wave: 'triangle' }),
        vary: 0,
    },
    readyUp: {
        voices: arpeggio([523, 784], 0.05, 0.12, 0.18, { wave: 'triangle' }),
        vary: 0,
    },
    teleportIn: {
        voices: [
            tone(200, 0.35, 0.28, { to: 2000, fm: [1.5, 1, 0.1] }),
            hiss(500, 8000, 0.3, 0.26),
            crack(3000, 0.03, 0.28, { delay: 0.3 }),
        ],
    },
    teleportOut: {
        voices: [
            crack(2000, 0.04, 0.45),
            tone(2000, 0.35, 0.26, { to: 200 }),
            boom(100, 0.25, 0.5),
        ],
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
            hiss(1500, 6000, 0.2, 0.32),
            tone(300, 0.2, 0.18, { to: 900 }),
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
        voices: [
            hiss(9000, 3000, 0.5, 0.45, { highpass: 2000, tremolo: [40, 0.5] }),
            thump(80, 0.1, 0.4),
        ],
    },
    splashIn: {
        voices: [
            hiss(3000, 600, 0.35, 0.55, { attack: 0.005, tremolo: [25, 0.5] }),
            thump(90, 0.15, 0.45),
            ...arpeggio([700, 900, 1150], 0.05, 0.05, 0.08, { delay: 0.1, to: 1400 }),
        ],
    },
    splashOut: {
        voices: [
            hiss(4000, 1500, 0.2, 0.32, { tremolo: [25, 0.5] }),
            ...arpeggio([1500, 1800], 0.12, 0.04, 0.07, { delay: 0.15, to: 2200 }),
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
                    bandpass: 3000,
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
        voices: [tone(1200, 0.03, 0.2)],
        vary: 0,
        limit: 2,
    },
}
