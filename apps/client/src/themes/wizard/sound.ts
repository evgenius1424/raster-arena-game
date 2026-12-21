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
        ...layer('meleeHit', 'strike', 0.5),
        voices: [thump(220, 0.08, 0.8), crack(1200, 0.04, 0.5, { bq: 3 }), bell(660, 0.22, 0.14)],
    },
    machine: {
        voices: [
            bell(880, 0.06, 0.14),
            crack(2900, 0.03, 0.32),
            thump(160, 0.05, 0.4),
            tone(660, 0.06, 0.16, { to: 330 }),
        ],
        vary: 0.05,
        limit: 6,
    },
    shotgun: {
        voices: [
            crack(4000, 0.08, 0.75, { bq: 0.8 }),
            ...chimes([659, 784, 880, 698], 0.012, 0.3, 0.1),
            boom(90, 0.25, 0.8),
            hiss(8000, 1500, 0.3, 0.38),
        ],
        limit: 3,
    },
    shotgunRack: {
        voices: [...chimes([880, 1046], 0.05, 0.2, 0.08), hiss(2000, 7000, 0.15, 0.08)],
        limit: 2,
    },
    grenade: {
        voices: [
            thump(300, 0.06, 0.6, { snap: [2.5, 0.006] }),
            crack(1500, 0.03, 0.4),
            bell(1320, 0.15, 0.1, { delay: 0.05 }),
            slosh(0.12, 0.14),
        ],
        limit: 3,
    },
    rocket: {
        voices: [
            hiss(1200, 2500, 0.4, 0.6, { attack: 0.02, hold: 0.05, bandpass: 1400, bq: 0.7 }),
            rumble(700, 200, 0.45, 0.6),
            boom(90, 0.25, 0.65),
            crackle(900, 0.3, 0.14),
        ],
        limit: 3,
    },
    rail: {
        voices: [
            crack(3000, 0.04, 0.95, { bq: 0.6, drive: 2 }),
            { wave: 'noise', freq: 2500, highpass: 800, release: 0.25, volume: 0.3 },
            boom(70, 0.6, 0.8, { delay: 0.03 }),
            rumble(600, 80, 1.2, 0.5, { delay: 0.05 }),
        ],
        echo: [0.11, 0.22],
        limit: 2,
    },
    railHum: {
        voices: [
            {
                wave: 'noise',
                freq: 1500,
                bandpass: 3000,
                bq: 1.5,
                attack: 0.2,
                release: 0.3,
                volume: 0.1,
                tremolo: [20, 0.7],
            },
        ],
        limit: 1,
    },
    plasma: {
        voices: [
            tone(620, 0.1, 0.28, { to: 310, fm: [1.5, 1, 0.05] }),
            tone(930, 0.05, 0.07),
            thump(240, 0.04, 0.22),
        ],
        vary: 0.05,
        limit: 6,
    },
    shaftStart: {
        voices: [
            tone(523, 0.12, 0.18, { attack: 0.03 }),
            tone(784, 0.12, 0.14, { attack: 0.03 }),
            crack(5000, 0.02, 0.2),
        ],
        limit: 2,
    },
    shaftLoop: {
        voices: [
            ...[523, 659, 784].map((f) =>
                loopVoice(tone(f, 0, 0.11, { vibrato: [5, 0.006] }), 1.5),
            ),
            loopVoice(tone(261, 0, 0.12), 1.5),
            loopVoice(
                {
                    wave: 'noise',
                    freq: 44100,
                    color: 'white',
                    bandpass: 1750,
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
        voices: [tone(784, 0.2, 0.18, { to: 523 }), tone(523, 0.25, 0.13)],
        limit: 2,
    },
    bfg: {
        voices: [
            tone(55, 0.6, 0.9, { to: 80, attack: 0.15, hold: 0.1 }),
            buzz(110, 0.4, 0.18, { lowpass: [300, 1200], q: 4, attack: 0.2, vibrato: [6, 0.05] }),
            hiss(800, 3000, 0.3, 0.24, { attack: 0.15 }),
            boom(60, 0.6, 0.9, { delay: 0.2 }),
            bell(233, 1, 0.13, { delay: 0.2 }),
            bell(330, 1, 0.1, { delay: 0.2 }),
        ],
        echo: [0.14, 0.28],
        limit: 2,
    },
    noAmmo: {
        voices: [
            hiss(3000, 800, 0.1, 0.24, { tremolo: [30, 0.6] }),
            tone(400, 0.08, 0.14, { to: 200 }),
        ],
        limit: 1,
    },
    weaponSwitch: {
        voices: [hiss(1500, 4000, 0.08, 0.14), bell(1760, 0.15, 0.09, { delay: 0.06 })],
        limit: 1,
    },
    ricochet: {
        voices: [bell(1100, 0.08, 0.08), crack(6000, 0.01, 0.2)],
        vary: 0.12,
        limit: 4,
    },
    rocketFly: {
        voices: [
            loopVoice(rumble(900, 900, 0, 0.35), 1.2),
            loopVoice(
                hiss(1500, 1500, 0, 0.22, { bandpass: 1500, bq: 0.8, tremolo: [11, 0.4] }),
                1.2,
            ),
            loopVoice(crackle(700, 0, 0.07, { highpass: 2000 }), 1.2),
        ],
        loop: true,
    },
    plasmaFly: {
        voices: [
            loopVoice(tone(660, 0, 0.15, { vibrato: [7, 0.04] }), 1),
            loopVoice(tone(990, 0, 0.05, { tremolo: [7, 0.5] }), 1),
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
        voices: [bell(1760, 0.1, 0.18), crack(3000, 0.01, 0.24), thump(250, 0.03, 0.2)],
        vary: 0.08,
        limit: 4,
    },
    explodeRocket: {
        ...layer('explodeRocket', 'blast', 0.58),
        voices: [...blast(55, 0.8), crackle(300, 0.6, 0.08, { highpass: 500, delay: 0.05 })],
        gain: 0.9,
        limit: 4,
    },
    explodeGrenade: {
        ...layer('explodeGrenade', 'debris', 0.6),
        voices: [...blast(50, 0.85), ...chimes([392, 330, 262], 0.03, 0.3, 0.05), slosh(0.4, 0.3)],
        gain: 0.9,
        limit: 4,
    },
    explodePlasma: {
        voices: [
            bell(1200, 0.15, 0.18),
            crack(5000, 0.02, 0.28),
            tone(900, 0.1, 0.22, { to: 300 }),
        ],
        limit: 6,
    },
    explodeBfg: {
        ...layer('explodeBfg', 'quake', 0.65),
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
        ...layer('footstep', 'step', 0.36),
        voices: [
            thump(100, 0.05, 0.38),
            crack(900, 0.03, 0.28, { bq: 2 }),
            hiss(2000, 500, 0.04, 0.07),
        ],
        vary: 0.08,
        spread: 0.06,
        limit: 8,
    },
    jump: {
        voices: [hiss(1200, 3000, 0.12, 0.17, { attack: 0.02 }), tone(200, 0.06, 0.1, { to: 260 })],
        limit: 3,
    },
    land: {
        ...layer('land', 'land', 0.42),
        voices: [
            thump(85, 0.14, 0.7),
            crack(700, 0.05, 0.32, { bq: 1.5 }),
            hiss(1500, 300, 0.1, 0.14),
        ],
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
        voices: [...grunt(140, 520, 0.22, 0.36), thump(130, 0.1, 0.48), bell(880, 0.12, 0.05)],
        limit: 2,
    },
    pain100: {
        voices: [
            ...grunt(125, 480, 0.3, 0.4, { drive: 2 }),
            thump(110, 0.14, 0.58),
            bell(740, 0.16, 0.06),
        ],
        limit: 2,
    },
    death: {
        voices: [
            ...grunt(160, 560, 0.6, 0.36, { to: 55 }),
            ...chimes([1046, 880, 698, 587], 0.08, 0.4, 0.07),
            thump(90, 0.3, 0.65),
        ],
        limit: 3,
    },
    gib: {
        voices: [
            crack(700, 0.1, 1, { bq: 0.7, drive: 2 }),
            boom(70, 0.4, 0.9),
            hiss(8000, 2000, 0.4, 0.3),
            ...chimes([2349, 2794, 3136], 0.03, 0.3, 0.06),
            slosh(0.3, 0.38),
        ],
        limit: 3,
    },
    respawn: {
        voices: [
            ...chimes([1046, 1318, 1568, 2093], 0.05, 0.5, 0.11),
            tone(260, 0.4, 0.18, { to: 520, attack: 0.1 }),
            hiss(4000, 8000, 0.3, 0.08, { highpass: 4000, attack: 0.2 }),
        ],
        echo: [0.12, 0.25],
        limit: 2,
    },
    pickupHealth5: {
        voices: [bubble(500, 0), bell(1568, 0.1, 0.13, { delay: 0.03 })],
    },
    pickupHealth25: {
        voices: [bubble(450, 0), bubble(600, 0.05), ...chimes([1318, 1760], 0.05, 0.14, 0.12)],
    },
    pickupHealth50: {
        voices: [
            bubble(400, 0),
            bubble(550, 0.05),
            bubble(700, 0.1),
            ...chimes([1046, 1318, 1568], 0.06, 0.2, 0.12),
        ],
    },
    pickupMega: {
        voices: [
            hiss(800, 3000, 0.4, 0.3, { bandpass: 1500, bq: 0.8, attack: 0.05 }),
            ...chimes([523, 659, 784, 1046, 1318, 1568], 0.05, 0.4, 0.12),
            boom(80, 0.4, 0.5),
        ],
        echo: [0.13, 0.28],
    },
    pickupArmor: {
        voices: [metal(440, 0.25, 0.22), bell(880, 0.35, 0.14, { delay: 0.04 })],
    },
    pickupArmorHeavy: {
        voices: [
            metal(330, 0.4, 0.26),
            bell(660, 0.5, 0.14, { delay: 0.05 }),
            bell(990, 0.5, 0.11, { delay: 0.1 }),
            boom(80, 0.35, 0.55),
        ],
    },
    pickupWeapon: {
        voices: [hiss(800, 3000, 0.15, 0.24), bell(587, 0.3, 0.17, { delay: 0.05 })],
    },
    pickupBoost: {
        voices: [
            {
                wave: 'noise',
                freq: 44100,
                color: 'pink',
                lowpass: 3000,
                release: 0.3,
                volume: 0.24,
                tremolo: [40, 0.7],
            },
            ...[440, 554, 659, 880].map((f) =>
                tone(f, 0.7, 0.1, { attack: 0.12, hold: 0.15, vibrato: [5, 0.005] }),
            ),
            boom(70, 0.4, 0.55),
        ],
        echo: [0.15, 0.3],
    },
    boostHum: {
        voices: [
            loopVoice(tone(220, 0, 0.12, { tremolo: [4, 0.3] }), 1.5),
            loopVoice(tone(330, 0, 0.08, { tremolo: [4, 0.3] }), 1.5),
            loopVoice(hiss(3000, 3000, 0, 0.04, { bandpass: 3000, bq: 4 }), 1.5),
        ],
        loop: true,
        gain: 0.7,
    },
    boostFire: {
        voices: [bell(880, 0.2, 0.14), tone(1760, 0.1, 0.11, { to: 880 })],
        limit: 3,
    },
    boostWarn: {
        voices: chimes([1760, 1760, 1760], 0.15, 0.08, 0.18),
        limit: 1,
    },
    boostEnd: {
        voices: chimes([880, 659, 523, 440], 0.07, 0.3, 0.12),
        limit: 1,
    },
    itemRespawn: {
        voices: [...chimes([2093, 2637], 0.04, 0.2, 0.09), hiss(4000, 9000, 0.15, 0.05)],
    },
    itemRespawnBig: {
        voices: [
            hiss(600, 4000, 0.4, 0.2, { attack: 0.1 }),
            boom(80, 0.4, 0.45),
            ...chimes([523, 784, 1046], 0.08, 0.6, 0.13),
        ],
        echo: [0.13, 0.28],
    },
    hit: {
        voices: [tone(830, 0.055, 0.24), tone(1245, 0.04, 0.08, { delay: 0.012 })],
        vary: 0.01,
        limit: 3,
    },
    kill: {
        voices: [bell(1175, 0.3, 0.2), bell(1760, 0.4, 0.2, { delay: 0.07 })],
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
        voices: chimes([659, 988, 1318], 0.07, 0.4, 0.16),
        vary: 0,
    },
    leadLost: {
        voices: chimes([988, 784, 622], 0.1, 0.4, 0.15),
        vary: 0,
    },
    matchEnd: {
        voices: chimes([880, 659, 523, 440], 0.2, 0.7, 0.16),
        echo: [0.13, 0.28],
        vary: 0,
    },
    countdownTick: {
        voices: [bell(440, 0.3, 0.18)],
        vary: 0,
    },
    fight: {
        voices: [bell(880, 0.8, 0.22), bell(1318, 0.6, 0.12)],
        echo: [0.13, 0.28],
        vary: 0,
    },
    clockWarn: {
        voices: chimes([659, 659], 0.14, 0.3, 0.14),
        vary: 0,
    },
    readyUp: {
        voices: chimes([523, 784], 0.06, 0.3, 0.12),
        vary: 0,
    },
    teleportIn: {
        voices: [hiss(400, 6000, 0.35, 0.26), ...chimes([784, 1046, 1568], 0.08, 0.3, 0.1)],
    },
    teleportOut: {
        voices: [
            ...chimes([1568, 1046, 784], 0.05, 0.3, 0.1),
            boom(100, 0.25, 0.45),
            hiss(6000, 600, 0.3, 0.2),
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
            hiss(1000, 5000, 0.25, 0.28),
            bell(1175, 0.3, 0.1, { delay: 0.05 }),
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
            loopVoice(crackle(400, 0, 0.04, { highpass: 3000 }), 2),
        ],
        loop: true,
    },
    lavaSizzle: {
        voices: [
            hiss(9000, 3000, 0.5, 0.42, { highpass: 2000, tremolo: [40, 0.5] }),
            thump(80, 0.1, 0.4),
        ],
    },
    splashIn: {
        voices: [
            hiss(3000, 600, 0.35, 0.52, { attack: 0.005, tremolo: [25, 0.5] }),
            thump(90, 0.15, 0.42),
            bubble(700, 0.1),
            bubble(900, 0.16),
        ],
    },
    splashOut: {
        voices: [hiss(4000, 1500, 0.2, 0.3, { tremolo: [25, 0.5] }), bubble(1500, 0.15)],
    },
    ambience: {
        voices: [
            loopVoice(
                {
                    wave: 'noise',
                    freq: 44100,
                    color: 'pink',
                    bandpass: 500,
                    bq: 1.5,
                    release: 0,
                    volume: 0.28,
                    tremolo: [0.25, 0.6],
                },
                4,
            ),
            loopVoice(crackle(300, 0, 0.02, { highpass: 3000 }), 4),
            loopVoice(tone(65, 0, 0.06), 4),
        ],
        loop: true,
    },
    uiTick: {
        voices: [bell(1760, 0.05, 0.12)],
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
