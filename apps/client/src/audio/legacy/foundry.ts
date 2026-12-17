import type { LegacySoundId as SoundId, LegacyPreset as SoundPreset } from './types'

export const LEGACY_FOUNDRY: Record<SoundId, SoundPreset> = {
    melee: {
        voices: [
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [2200, 500],
                attack: 0.01,
                release: 0.12,
                volume: 0.5,
            },
            { wave: 'saw', freq: 95, to: 60, lowpass: 600, release: 0.1, volume: 0.4 },
        ],
    },
    meleeHit: {
        voices: [
            { wave: 'noise', freq: 9000, lowpass: 2600, drive: 2, release: 0.08, volume: 0.7 },
            { wave: 'sine', freq: 170, to: 50, release: 0.14, volume: 0.9 },
            { wave: 'square', freq: 1400, to: 380, crush: 3, release: 0.06, volume: 0.22 },
        ],
    },
    machine: {
        voices: [
            {
                wave: 'square',
                freq: 950,
                to: 280,
                duty: 0.3,
                lowpass: 4000,
                release: 0.06,
                volume: 0.3,
            },
            { wave: 'noise', freq: 12000, lowpass: [7000, 1500], release: 0.05, volume: 0.45 },
            { wave: 'sine', freq: 150, to: 60, release: 0.07, volume: 0.6 },
        ],
        vary: 0.06,
        limit: 6,
    },
    shotgun: {
        voices: [
            {
                wave: 'noise',
                freq: 11000,
                lowpass: [5200, 350],
                hold: 0.02,
                release: 0.32,
                drive: 2,
                volume: 1,
            },
            { wave: 'sine', freq: 115, to: 38, release: 0.26, volume: 0.9 },
            { wave: 'square', freq: 260, to: 90, lowpass: 1200, release: 0.08, volume: 0.25 },
        ],
        echo: [0.07, 0.22],
    },
    grenade: {
        voices: [
            { wave: 'sine', freq: 320, to: 110, release: 0.11, volume: 0.8 },
            { wave: 'noise', freq: 8000, lowpass: 1300, release: 0.08, volume: 0.4 },
            { wave: 'square', freq: 1800, release: 0.02, delay: 0.09, volume: 0.12 },
        ],
    },
    rocket: {
        voices: [
            {
                wave: 'noise',
                freq: 10000,
                lowpass: [3200, 500],
                hold: 0.05,
                release: 0.38,
                volume: 0.75,
            },
            { wave: 'saw', freq: 230, to: 75, lowpass: 900, release: 0.32, volume: 0.4 },
            { wave: 'sine', freq: 90, to: 45, release: 0.2, volume: 0.6 },
        ],
    },
    rail: {
        voices: [
            { wave: 'saw', freq: 2600, to: 180, lowpass: [9000, 700], release: 0.5, volume: 0.35 },
            {
                wave: 'sine',
                freq: 1250,
                to: 1900,
                hold: 0.05,
                release: 0.4,
                vibrato: [32, 0.02],
                volume: 0.28,
            },
            { wave: 'noise', freq: 14000, highpass: 3000, release: 0.1, volume: 0.35 },
            { wave: 'sine', freq: 110, to: 55, release: 0.2, volume: 0.5 },
        ],
        echo: [0.09, 0.28],
    },
    plasma: {
        voices: [
            {
                wave: 'square',
                freq: 1500,
                to: 480,
                duty: 0.25,
                lowpass: 5000,
                release: 0.1,
                volume: 0.25,
            },
            { wave: 'sine', freq: 720, to: 280, release: 0.12, volume: 0.4 },
        ],
        limit: 6,
    },
    shaft: {
        voices: [
            { wave: 'noise', freq: 2200, lowpass: 3200, crush: 3, release: 0.09, volume: 0.35 },
            {
                wave: 'saw',
                freq: 120,
                vibrato: [40, 0.2],
                lowpass: 1400,
                hold: 0.04,
                release: 0.05,
                volume: 0.3,
            },
        ],
        vary: 0.08,
        limit: 2,
    },
    bfg: {
        voices: [
            { wave: 'sine', freq: 85, to: 38, attack: 0.04, hold: 0.2, release: 0.6, volume: 0.8 },
            {
                wave: 'saw',
                freq: 380,
                to: 1600,
                attack: 0.18,
                release: 0.3,
                lowpass: [700, 4200],
                volume: 0.28,
            },
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [400, 2200],
                attack: 0.1,
                release: 0.6,
                volume: 0.4,
            },
        ],
        echo: [0.12, 0.35],
    },
    explodeRocket: {
        voices: [
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [4200, 180],
                hold: 0.05,
                release: 0.85,
                drive: 3,
                volume: 1,
            },
            { wave: 'sine', freq: 72, to: 28, release: 0.6, volume: 1 },
            { wave: 'noise', freq: 600, highpass: 1800, release: 0.4, volume: 0.25 },
        ],
        echo: [0.1, 0.28],
    },
    explodeGrenade: {
        voices: [
            {
                wave: 'noise',
                freq: 9000,
                lowpass: [3600, 160],
                hold: 0.04,
                release: 0.75,
                drive: 3,
                volume: 1,
            },
            { wave: 'sine', freq: 64, to: 26, release: 0.55, volume: 1 },
            { wave: 'square', freq: 220, to: 60, lowpass: 900, release: 0.2, volume: 0.25 },
        ],
        echo: [0.11, 0.25],
    },
    explodePlasma: {
        voices: [
            { wave: 'sine', freq: 950, to: 200, release: 0.12, volume: 0.3 },
            { wave: 'noise', freq: 9000, lowpass: 3000, release: 0.08, volume: 0.3 },
        ],
        limit: 6,
    },
    hit: {
        voices: [
            { wave: 'sine', freq: 1800, release: 0.05, volume: 0.3 },
            { wave: 'sine', freq: 2700, release: 0.04, delay: 0.015, volume: 0.2 },
        ],
        vary: 0.02,
    },
    pain: {
        voices: [
            {
                wave: 'square',
                freq: 230,
                to: 140,
                crush: 4,
                lowpass: 1500,
                release: 0.14,
                volume: 0.32,
            },
            { wave: 'noise', freq: 6000, lowpass: 900, release: 0.1, volume: 0.25 },
        ],
        vary: 0.08,
        limit: 2,
    },
    death: {
        voices: [
            {
                wave: 'saw',
                freq: 320,
                to: 45,
                lowpass: [3000, 260],
                crush: 3,
                release: 0.7,
                volume: 0.45,
            },
            { wave: 'noise', freq: 9000, lowpass: [2200, 200], release: 0.5, volume: 0.4 },
            { wave: 'square', freq: 1600, to: 200, crush: 6, release: 0.25, volume: 0.1 },
        ],
    },
    jump: {
        voices: [{ wave: 'sine', freq: 300, to: 620, release: 0.08, volume: 0.18 }],
        limit: 2,
    },
    respawn: {
        voices: [
            {
                wave: 'sine',
                freq: 200,
                to: 820,
                attack: 0.05,
                release: 0.35,
                vibrato: [12, 0.03],
                volume: 0.35,
            },
            { wave: 'triangle', freq: 400, to: 1640, attack: 0.1, release: 0.3, volume: 0.18 },
        ],
        echo: [0.1, 0.3],
    },
    noAmmo: {
        voices: [
            { wave: 'square', freq: 300, release: 0.04, volume: 0.22 },
            { wave: 'square', freq: 220, release: 0.04, delay: 0.06, volume: 0.22 },
        ],
        limit: 1,
    },
    pickupWeapon: {
        voices: [
            { wave: 'noise', freq: 12000, highpass: 2000, release: 0.03, volume: 0.35 },
            { wave: 'square', freq: 600, lowpass: 3000, release: 0.04, volume: 0.18 },
            { wave: 'square', freq: 900, lowpass: 3000, release: 0.07, delay: 0.05, volume: 0.18 },
        ],
    },
    pickupHealth: {
        voices: [
            { wave: 'sine', freq: 660, release: 0.1, volume: 0.3 },
            { wave: 'sine', freq: 990, release: 0.15, delay: 0.07, volume: 0.3 },
        ],
    },
    pickupMega: {
        voices: [523, 659, 784, 1046].map((freq, i) => ({
            wave: 'sine' as const,
            freq,
            release: 0.25,
            delay: i * 0.06,
            volume: 0.26,
        })),
        echo: [0.11, 0.3],
    },
    pickupArmor: {
        voices: [
            { wave: 'triangle', freq: 220, to: 330, hold: 0.05, release: 0.25, volume: 0.4 },
            { wave: 'noise', freq: 9000, highpass: 1500, lowpass: 6000, release: 0.1, volume: 0.3 },
        ],
    },
    pickupShard: {
        voices: [
            { wave: 'triangle', freq: 1200, release: 0.1, volume: 0.25 },
            { wave: 'triangle', freq: 1600, release: 0.12, delay: 0.04, volume: 0.25 },
        ],
    },
    pickupPower: {
        voices: [
            {
                wave: 'saw',
                freq: 110,
                to: 880,
                attack: 0.1,
                hold: 0.2,
                release: 0.5,
                lowpass: [400, 5000],
                vibrato: [6, 0.05],
                volume: 0.35,
            },
            { wave: 'sine', freq: 55, hold: 0.3, release: 0.5, volume: 0.5 },
        ],
        echo: [0.15, 0.4],
    },
    matchStart: {
        voices: [
            { wave: 'square', freq: 440, lowpass: 3000, release: 0.15, volume: 0.25 },
            { wave: 'square', freq: 440, lowpass: 3000, release: 0.15, delay: 0.25, volume: 0.25 },
            {
                wave: 'square',
                freq: 880,
                lowpass: 3000,
                hold: 0.2,
                release: 0.3,
                delay: 0.5,
                volume: 0.25,
            },
        ],
    },
    matchEnd: {
        voices: [880, 660, 440].map((freq, i) => ({
            wave: 'sine' as const,
            freq,
            hold: 0.05,
            release: 0.35,
            delay: i * 0.18,
            volume: 0.3,
        })),
        echo: [0.12, 0.3],
    },
}
