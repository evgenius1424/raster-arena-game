import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const PIZZA_WEAPON_NAMES = [
    'Pizza Cutter',
    'Pepper Mill',
    'Grater',
    'Artichoke',
    'Hot Chili',
    'Olive Oil',
    'Pepperoni',
    'Mozzarella',
    'Family Size',
]

export const PIZZA_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0xff6a4d,
    armor: 0xf2c25a,
    danger: 0xff4343,
    boost: 0xc48bff,
    panel: 0x2a1018,
    panelEdge: 0xe9a94e,
    text: 0xfff4de,
    dim: 0xd6a88c,
    accent: 0x9ccc5e,
}

const cream = 0xfff0c4,
    gold = 0xffd45e,
    chili = 0xff7a3c,
    leaf = 0xa9d36a,
    salami = 0xff8a5c

export const PIZZA_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#ffb45a',
        top: '#e2432a',
        deep: '#5c0f12',
        blotch: '#ff8a4a',
        ember: 0xff7a3c,
    },
    portals: ['#ffc45a', '#a2d66a'],
    portalFrame: '#c97a4a',
    pad: '#ffe08a',
    padBase: '#c2492f',
}

export const PIZZA_FX: FxStyle = {
    mark: 0x5a1a12,
    projectile: {
        rocket: {
            light: light(98, 75, 0.28),
            glow: 0xffa04a,
            glowSize: 13,
            trail: 'smoke',
            trailColor: 0xffe2c0,
            upright: true,
        },
        grenade: { glow: leaf, glowSize: 9, trail: 'none', trailColor: leaf },
        plasma: {
            light: light(60, 75, 0.15),
            glow: salami,
            glowSize: 9,
            trail: 'none',
            trailColor: salami,
        },
        bfg: {
            light: light(130, 75, 0.34),
            glow: gold,
            glowSize: 26,
            trail: 'sparks',
            trailColor: 0xffe6a4,
            upright: true,
        },
    },
    explosion: {
        rocket: blast(38, 20, 140, 390, 0xfff6cc, chili, 0xa5281a),
        grenade: blast(38, 18, 128, 350, 0xfbffdc, 0xc2dd7a, 0x5f7a35),
        plasma: blast(12, 6, 70, 175, 0xfff0dc, salami, 0xa5281a),
        bfg: blast(60, 32, 170, 460, 0xfffbe4, gold, 0xc2492f),
    },
    muzzle: {
        0: flash(cream, 46, 80, 0.13),
        1: flash(0xffd9a0, 62, 64, 0.14),
        2: flash(gold, 105, 143, 0.28),
        3: flash(leaf, 80, 120, 0.2),
        4: flash(chili, 100, 160, 0.26),
        5: flash(0xf4e06a, 104, 120, 0.28),
        6: flash(salami, 70, 90, 0.18),
        7: flash(cream, 70, 87, 0.18),
        8: flash(gold, 118, 180, 0.32),
    },
    rail: { core: 0xfffbd4, glow: 0xe6cc3a },
    shaft: { core: 0xfffaea, glow: 0xffcf74 },
    impact: cream,
    melee: cream,
    hit: 0xffd8b0,
    death: 0xfff0d4,
    dust: 0xf6e6cc,
    debris: 0xd9983f,
    solid: true,
    scraps: [0xc43d27, 0xffd884, 0x5f9a42, 0xfff3d6],
    item: {
        health5: 0xff7a5a,
        health25: 0xe9c79a,
        health50: 0xffc45e,
        health100: 0xffb040,
        armor50: 0xc2d0d4,
        armor100: 0xff6a4d,
        boost: 0xb26bff,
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
        smoke: 0xf0dcc4,
        light: { radius: reach, decay, attack: 0, power: 0.28 },
    }
}
