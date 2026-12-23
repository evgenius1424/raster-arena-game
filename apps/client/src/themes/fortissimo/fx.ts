import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const FORTISSIMO_WEAPON_NAMES = [
    'Baton',
    'Cello',
    'Trumpet',
    'Metronome',
    'Tuba',
    'Violin',
    'Accordion',
    'Theremin',
    '1812',
]

export const FORTISSIMO_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x7fd87a,
    armor: 0xffcf5a,
    danger: 0xff5a5c,
    boost: 0xc98aff,
    panel: 0x1a0b12,
    panelEdge: 0xd9a24a,
    text: 0xfff1d9,
    dim: 0xc2a192,
    accent: 0xf0b449,
}

const brass = 0xffc65a,
    ember = 0xff8a34,
    string = 0xffb84d,
    chord = 0xffe08a,
    ether = 0x4fe8d4

export const FORTISSIMO_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#fff2b8',
        top: '#e8982f',
        deep: '#5c2410',
        blotch: '#ffcf62',
        ember: 0xffc65a,
    },
    portals: ['#4fe8d4', '#ff8fb4'],
    portalFrame: '#c8923c',
    pad: '#fbeed2',
    padBase: '#8e2237',
}

export const FORTISSIMO_FX: FxStyle = {
    mark: 0x14080c,
    projectile: {
        rocket: {
            light: light(98, 75, 0.28),
            glow: brass,
            glowSize: 14,
            trail: 'smoke',
            trailColor: brass,
        },
        grenade: { glow: ember, glowSize: 6, trail: 'none', trailColor: brass },
        plasma: {
            light: light(60, 75, 0.16),
            glow: chord,
            glowSize: 9,
            trail: 'none',
            trailColor: chord,
        },
        bfg: {
            light: light(130, 75, 0.36),
            glow: ember,
            glowSize: 22,
            trail: 'sparks',
            trailColor: brass,
        },
    },
    explosion: {
        rocket: blast(38, 20, 140, 390, 0xfff3cc, ember, 0xa8372a),
        grenade: blast(38, 18, 128, 350, 0xfff2cc, 0xffa94a, 0x9a4420),
        plasma: blast(12, 6, 70, 175, 0xfffbe2, chord, 0xb06a24),
        bfg: blast(60, 32, 170, 460, 0xfff6d8, 0xffa336, 0xb52c34),
    },
    muzzle: {
        0: flash(0xfff0c8, 46, 80, 0.13),
        1: flash(string, 62, 64, 0.14),
        2: flash(brass, 105, 143, 0.32),
        3: flash(ember, 80, 120, 0.22),
        4: flash(ember, 100, 160, 0.3),
        5: flash(string, 90, 103, 0.28),
        6: flash(chord, 70, 90, 0.18),
        7: flash(ether, 70, 87, 0.18),
        8: flash(ember, 118, 180, 0.33),
    },
    rail: { core: 0xfffbe8, glow: string },
    shaft: { core: 0xe2fffa, glow: 0x25d9c4 },
    impact: brass,
    melee: 0xfff0c8,
    hit: 0xffffff,
    death: 0xffe2a0,
    dust: 0xc49a7c,
    debris: 0x9a5a3c,
    scraps: [0xfbf1dc, 0xf3dfba, 0xffffff, 0xc4485a],
    item: {
        health5: 0x5cc866,
        health25: 0xffcf3f,
        health50: 0xff8a34,
        health100: 0x3f9cff,
        armor50: 0xffd23f,
        armor100: 0xf23f4c,
        boost: 0xb65cff,
    },
}

function light(radius: number, decay: number, power: number) {
    return { radius, attack: 14, decay, power }
}

function flash(color: number, radius: number, decay: number, power: number) {
    return { color, radius, attack: 5, decay, power }
}

function blast(
    radius: number,
    sparks: number,
    reach: number,
    decay: number,
    core: number,
    fire: number,
    edge: number,
) {
    return {
        radius,
        sparks,
        core,
        fire,
        edge,
        smoke: 0x6a5054,
        light: { radius: reach, decay, attack: 0, power: 0.3 },
    }
}
