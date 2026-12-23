import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const HOSPITAL_WEAPON_NAMES = [
    'Paddles',
    'Stitches',
    'Sneeze',
    'Jelly',
    'Oxygen',
    'Big Needle',
    'Pills',
    'X-Ray',
    'The Bill',
]

export const HOSPITAL_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x6dffc0,
    armor: 0xffcf5a,
    danger: 0xff5a5c,
    boost: 0xd9a0ff,
    panel: 0x0a1d26,
    panelEdge: 0x7fc0b4,
    text: 0xf2fbf4,
    dim: 0x9dbdb8,
    accent: 0x8fe6cf,
}

const mint = 0x9ff5da,
    cough = 0xd8f58a,
    lime = 0x8df06a,
    flame = 0xff9a4a,
    clear = 0x9fe8ff,
    paper = 0xffe9a8

export const HOSPITAL_TERRAIN: TerrainStyle = {
    lava: { crest: '#f2ffd0', top: '#8fd94e', deep: '#1f5a3a', blotch: '#d2f58a', ember: 0xc8f57a },
    portals: ['#6dffc0', '#ff9a8a'],
    portalFrame: '#a9c2c4',
    pad: '#f6f0df',
    padBase: '#c8494a',
}

export const HOSPITAL_FX: FxStyle = {
    mark: 0x0a1a20,
    projectile: {
        rocket: {
            light: light(98, 75, 0.28),
            glow: flame,
            glowSize: 12,
            trail: 'smoke',
            trailColor: 0xe6fbff,
        },
        grenade: { glow: lime, glowSize: 8, trail: 'none', trailColor: lime },
        plasma: {
            light: light(60, 75, 0.16),
            glow: mint,
            glowSize: 9,
            trail: 'none',
            trailColor: mint,
        },
        bfg: {
            light: light(130, 75, 0.36),
            glow: paper,
            glowSize: 24,
            trail: 'sparks',
            trailColor: 0xffffff,
        },
    },
    explosion: {
        rocket: blast(38, 20, 140, 390, 0xf4ffff, flame, 0x2f8a8a),
        grenade: blast(38, 18, 128, 350, 0xf4ffd2, lime, 0x2f8a4a),
        plasma: blast(12, 6, 70, 175, 0xffffff, mint, 0x3a8a80),
        bfg: blast(60, 32, 170, 460, 0xfffbe2, paper, 0xb0463c),
    },
    muzzle: {
        0: flash(clear, 46, 80, 0.13),
        1: flash(mint, 62, 64, 0.14),
        2: flash(cough, 105, 143, 0.32),
        3: flash(lime, 80, 120, 0.22),
        4: flash(flame, 100, 160, 0.3),
        5: flash(clear, 90, 103, 0.28),
        6: flash(mint, 70, 90, 0.18),
        7: flash(clear, 70, 87, 0.18),
        8: flash(paper, 118, 180, 0.33),
    },
    rail: { core: 0xffffff, glow: 0xff7a8c },
    shaft: { core: 0xf0fdff, glow: 0x4fc8ff },
    impact: mint,
    melee: clear,
    hit: 0xffffff,
    death: 0xc8fff0,
    dust: 0x9fc0b8,
    debris: 0x84b9ac,
    scraps: [0xf6f0df, 0xffffff, 0xd6f3e8, 0xe2474a],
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
        smoke: 0x5a7478,
        light: { radius: reach, decay, attack: 0, power: 0.3 },
    }
}
