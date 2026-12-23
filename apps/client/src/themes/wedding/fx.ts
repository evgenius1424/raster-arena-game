import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const WEDDING_WEAPON_NAMES = [
    'Selfie Stick',
    'Bubbles',
    'Confetti',
    'Air Fryer',
    'Drone',
    'Lab Diamond',
    'Photo Booth',
    'Neon Sign',
    'Disco Ball',
]

export const WEDDING_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x7fd87a,
    armor: 0xffcf5a,
    danger: 0xff6276,
    boost: 0xc98aff,
    panel: 0x181222,
    panelEdge: 0xe0a88e,
    text: 0xfff6ea,
    dim: 0xb9a9bf,
    accent: 0xff9cba,
}

const spark = 0xffd9a0,
    glaze = 0xff8fb4,
    facet = 0x8fdcff,
    print = 0xf6f0ff,
    soap = 0xa8e6f4,
    neon = 0xff4f9a

export const WEDDING_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#ffe9c4',
        top: '#e0824a',
        deep: '#57233a',
        blotch: '#f8b070',
        ember: 0xffc08a,
    },
    portals: ['#ff7fb4', '#7fd6ff'],
    portalFrame: '#d9c0b8',
    pad: '#fdf2ea',
    padBase: '#d76a8e',
}

export const WEDDING_FX: FxStyle = {
    mark: 0x3d222c,
    projectile: {
        rocket: {
            light: light(98, 75, 0.28),
            glow: soap,
            glowSize: 14,
            trail: 'smoke',
            trailColor: soap,
            upright: true,
        },
        grenade: { glow: glaze, glowSize: 6, trail: 'none', trailColor: glaze },
        plasma: {
            light: light(60, 75, 0.16),
            glow: print,
            glowSize: 9,
            trail: 'none',
            trailColor: print,
            upright: true,
        },
        bfg: {
            light: light(130, 75, 0.36),
            glow: 0xe6c8ff,
            glowSize: 24,
            trail: 'sparks',
            trailColor: print,
        },
    },
    explosion: {
        rocket: blast(38, 22, 140, 390, 0xfff6ea, 0xffa06a, 0xc4506a),
        grenade: blast(38, 18, 128, 350, 0xfff2e0, 0xff9470, 0xb84a78),
        plasma: blast(12, 7, 70, 175, 0xffffff, 0xf0e4ff, 0xb79ae0),
        bfg: blast(60, 34, 170, 460, 0xffffff, 0xe0a8ff, 0x7f5fe0),
    },
    muzzle: {
        0: flash(print, 46, 80, 0.13),
        1: flash(soap, 62, 64, 0.14),
        2: flash(spark, 105, 143, 0.32),
        3: flash(glaze, 80, 120, 0.22),
        4: flash(soap, 100, 160, 0.28),
        5: flash(facet, 90, 103, 0.28),
        6: flash(print, 78, 90, 0.22),
        7: flash(neon, 70, 87, 0.18),
        8: flash(0xe0a8ff, 118, 180, 0.33),
    },
    rail: { core: 0xffffff, glow: facet },
    shaft: { core: 0xffeaf4, glow: neon },
    impact: soap,
    melee: print,
    hit: 0xffffff,
    death: 0xffc6da,
    dust: 0xd9c6c4,
    debris: 0xb58a72,
    scraps: [0xffffff, 0xff7fae, 0xffc24a, 0x7fdcec, 0x9a86f0],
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
        smoke: 0x776a7c,
        light: { radius: reach, decay, attack: 0, power: 0.3 },
    }
}
