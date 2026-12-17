import type {
    LegacySoundId as SoundId,
    LegacyPreset as SoundPreset,
    LegacyVoice as Voice,
} from './types'

export const LEGACY_WIZARD: Record<SoundId, SoundPreset> = {
    melee: {
        voices: [
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [500, 2200],
                attack: 0.03,
                release: 0.12,
                volume: 0.45,
            },
            { wave: 'triangle', freq: 190, to: 120, release: 0.06, delay: 0.08, volume: 0.4 },
        ],
    },
    meleeHit: {
        voices: [
            { wave: 'triangle', freq: 170, to: 85, release: 0.11, volume: 0.8 },
            { wave: 'noise', freq: 8000, lowpass: 1500, release: 0.05, volume: 0.5 },
            { wave: 'sine', freq: 1568, release: 0.22, volume: 0.14 },
        ],
    },
    machine: {
        voices: [
            { wave: 'sine', freq: 2000, to: 3100, release: 0.06, volume: 0.24 },
            { wave: 'noise', freq: 14000, highpass: 5000, release: 0.04, volume: 0.22 },
            { wave: 'triangle', freq: 1300, to: 880, release: 0.05, volume: 0.2 },
        ],
        vary: 0.08,
        limit: 6,
    },
    shotgun: {
        voices: [
            { wave: 'noise', freq: 14000, highpass: 3000, release: 0.26, volume: 0.5 },
            { wave: 'sine', freq: 150, to: 55, release: 0.16, volume: 0.6 },
            ...chime([2093, 2637, 3136, 3729], 0.018, 0.16, 0.13),
        ],
        echo: [0.08, 0.2],
    },
    grenade: {
        voices: [
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [500, 1600],
                attack: 0.04,
                release: 0.12,
                volume: 0.4,
            },
            { wave: 'sine', freq: 640, to: 200, release: 0.045, volume: 0.45 },
            { wave: 'sine', freq: 2400, release: 0.1, delay: 0.05, volume: 0.12 },
        ],
    },
    rocket: {
        voices: [
            {
                wave: 'noise',
                freq: 4000,
                lowpass: [700, 2600],
                drive: 2,
                attack: 0.03,
                hold: 0.1,
                release: 0.4,
                vibrato: [14, 0.3],
                volume: 0.75,
            },
            { wave: 'sine', freq: 130, to: 70, release: 0.4, volume: 0.45 },
        ],
    },
    rail: {
        voices: [
            {
                wave: 'noise',
                freq: 7000,
                crush: 4,
                drive: 4,
                lowpass: [9000, 1100],
                hold: 0.03,
                release: 0.4,
                volume: 0.6,
            },
            {
                wave: 'saw',
                freq: 62,
                vibrato: [25, 0.4],
                lowpass: 1200,
                release: 0.42,
                volume: 0.32,
            },
            {
                wave: 'sine',
                freq: 48,
                to: 32,
                attack: 0.05,
                release: 0.6,
                delay: 0.08,
                volume: 0.5,
            },
        ],
        echo: [0.14, 0.3],
    },
    plasma: {
        voices: [
            { wave: 'sine', freq: 520, to: 800, vibrato: [18, 0.05], release: 0.14, volume: 0.3 },
            { wave: 'triangle', freq: 1040, to: 1600, release: 0.1, volume: 0.14 },
        ],
        limit: 6,
    },
    shaft: {
        voices: [
            {
                wave: 'sine',
                freq: 880,
                vibrato: [7, 0.03],
                hold: 0.05,
                release: 0.06,
                volume: 0.18,
            },
            {
                wave: 'sine',
                freq: 1320,
                vibrato: [7, 0.03],
                hold: 0.05,
                release: 0.06,
                volume: 0.1,
            },
            { wave: 'noise', freq: 14000, highpass: 6000, release: 0.08, volume: 0.06 },
        ],
        vary: 0.02,
        limit: 2,
    },
    bfg: {
        voices: [
            ...[110, 130.8, 164.8].map(
                (freq): Voice => ({
                    wave: 'saw',
                    freq,
                    lowpass: 900,
                    vibrato: [5, 0.02],
                    attack: 0.15,
                    hold: 0.3,
                    release: 0.6,
                    volume: 0.22,
                }),
            ),
            { wave: 'sine', freq: 55, to: 30, attack: 0.1, hold: 0.2, release: 0.6, volume: 0.6 },
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [300, 1800],
                attack: 0.3,
                release: 0.5,
                volume: 0.3,
            },
        ],
        echo: [0.2, 0.38],
    },
    explodeRocket: {
        voices: [
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [3000, 260],
                drive: 2.5,
                hold: 0.08,
                release: 0.9,
                volume: 1,
            },
            { wave: 'sine', freq: 62, to: 30, release: 0.6, volume: 0.9 },
            { wave: 'noise', freq: 400, highpass: 1500, release: 0.55, volume: 0.3 },
        ],
        echo: [0.1, 0.25],
    },
    explodeGrenade: {
        voices: [
            { wave: 'noise', freq: 14000, highpass: 4000, release: 0.2, volume: 0.45 },
            { wave: 'sine', freq: 400, to: 950, vibrato: [30, 0.3], release: 0.3, volume: 0.25 },
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [2400, 280],
                drive: 2,
                release: 0.6,
                volume: 0.7,
            },
            { wave: 'sine', freq: 70, to: 35, release: 0.5, volume: 0.8 },
        ],
        echo: [0.11, 0.22],
    },
    explodePlasma: {
        voices: [
            { wave: 'sine', freq: 1200, to: 2400, release: 0.12, volume: 0.2 },
            { wave: 'triangle', freq: 600, release: 0.1, volume: 0.18 },
        ],
        limit: 6,
    },
    hit: {
        voices: [{ wave: 'triangle', freq: 2093, release: 0.08, volume: 0.28 }],
        vary: 0.02,
    },
    pain: {
        voices: [
            {
                wave: 'saw',
                freq: 190,
                to: 120,
                lowpass: 700,
                vibrato: [8, 0.05],
                release: 0.15,
                volume: 0.42,
            },
            { wave: 'noise', freq: 6000, lowpass: 600, release: 0.08, volume: 0.25 },
        ],
        vary: 0.08,
        limit: 2,
    },
    death: {
        voices: [
            {
                wave: 'saw',
                freq: 220,
                to: 60,
                lowpass: [1200, 200],
                vibrato: [6, 0.06],
                release: 0.8,
                volume: 0.45,
            },
            { wave: 'sine', freq: 1500, to: 3000, release: 0.5, delay: 0.2, volume: 0.1 },
        ],
        echo: [0.13, 0.25],
    },
    jump: {
        voices: [
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [400, 1600],
                attack: 0.02,
                release: 0.08,
                volume: 0.15,
            },
        ],
        limit: 2,
    },
    respawn: {
        voices: chime([784, 988, 1175, 1568], 0.05, 0.3, 0.2, 'triangle'),
        echo: [0.12, 0.35],
    },
    noAmmo: {
        voices: [
            { wave: 'noise', freq: 900, lowpass: 900, crush: 6, release: 0.12, volume: 0.3 },
            { wave: 'sine', freq: 300, to: 150, release: 0.1, volume: 0.2 },
        ],
        limit: 1,
    },
    pickupWeapon: {
        voices: [
            { wave: 'triangle', freq: 523, to: 1046, release: 0.15, volume: 0.25 },
            { wave: 'noise', freq: 14000, highpass: 6000, release: 0.1, volume: 0.1 },
        ],
    },
    pickupHealth: {
        voices: [
            { wave: 'sine', freq: 880, vibrato: [9, 0.02], release: 0.2, volume: 0.25 },
            { wave: 'sine', freq: 1320, release: 0.25, delay: 0.06, volume: 0.22 },
        ],
    },
    pickupMega: {
        voices: chime([523, 659, 784, 1046, 1318], 0.04, 0.4, 0.2, 'triangle'),
        echo: [0.12, 0.35],
    },
    pickupArmor: {
        voices: [
            { wave: 'sine', freq: 440, release: 0.6, volume: 0.3 },
            { wave: 'sine', freq: 1108, release: 0.4, volume: 0.15 },
            { wave: 'sine', freq: 1636, release: 0.25, volume: 0.1 },
        ],
    },
    pickupShard: {
        voices: [
            { wave: 'sine', freq: 1760, release: 0.25, volume: 0.2 },
            { wave: 'sine', freq: 2640, release: 0.2, volume: 0.1 },
        ],
    },
    pickupPower: {
        voices: [
            {
                wave: 'sine',
                freq: 220,
                to: 1760,
                vibrato: [10, 0.08],
                attack: 0.2,
                release: 0.6,
                volume: 0.3,
            },
            {
                wave: 'triangle',
                freq: 330,
                to: 2640,
                vibrato: [10, 0.08],
                attack: 0.2,
                release: 0.6,
                volume: 0.15,
            },
            { wave: 'noise', freq: 14000, highpass: 5000, attack: 0.2, release: 0.6, volume: 0.08 },
        ],
        echo: [0.18, 0.4],
    },
    matchStart: {
        voices: [
            { wave: 'sine', freq: 98, release: 1.2, volume: 0.5 },
            { wave: 'sine', freq: 254.8, release: 0.9, volume: 0.2 },
            { wave: 'sine', freq: 431, release: 0.6, volume: 0.1 },
            { wave: 'noise', freq: 9000, lowpass: 400, release: 0.3, volume: 0.3 },
        ],
    },
    matchEnd: {
        voices: chime([1568, 1175, 988, 784], 0.16, 0.4, 0.22, 'triangle'),
        echo: [0.14, 0.35],
    },
}

function chime(
    notes: number[],
    gap: number,
    release: number,
    volume: number,
    wave: Voice['wave'] = 'sine',
): Voice[] {
    return notes.map((freq, i) => ({ wave, freq, release, delay: i * gap, volume }))
}
