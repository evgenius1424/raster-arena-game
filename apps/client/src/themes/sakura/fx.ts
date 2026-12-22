import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const SAKURA_WEAPON_NAMES = [
    'Katana',
    'Senbon',
    'Matchlock',
    'Horoku',
    'Fire Arrow',
    'Yumi',
    'Shuriken',
    'Foxfire',
    'Dragon',
]

export const SAKURA_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x9fdc8c,
    armor: 0xf2c463,
    danger: 0xff5d5d,
    boost: 0xd39aff,
    panel: 0x1d1c33,
    panelEdge: 0xf3b9c8,
    text: 0xfff7f0,
    dim: 0xb7a5b8,
    accent: 0xffa9bf,
}

const flame = 0xff8a3a,
    ember = 0xffc46b,
    blossom = 0xff9fbc,
    steel = 0xcfe2ff,
    foxfire = 0x4fe0d6,
    jade = 0x7fe39a,
    pearl = 0xd59bff

export const SAKURA_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#ffe2b0',
        top: '#f07a3c',
        deep: '#7d1f2e',
        blotch: '#ffb765',
        ember: 0xffa04d,
    },
    portals: ['#4fd8d2', '#ff9fbc'],
    portalFrame: '#c2513f',
    pad: '#ffa9bf',
    padBase: '#4a3a58',
}

export const SAKURA_FX: FxStyle = {
    mark: 0x14111f,
    solid: true,
    projectile: {
        rocket: {
            light: light(96, 75, 0.27),
            glow: flame,
            glowSize: 13,
            trail: 'smoke',
            trailColor: ember,
        },
        grenade: { glow: ember, glowSize: 6, trail: 'none', trailColor: flame },
        plasma: {
            light: light(62, 75, 0.15),
            glow: steel,
            glowSize: 7,
            trail: 'none',
            trailColor: steel,
        },
        bfg: {
            light: light(124, 75, 0.32),
            glow: pearl,
            glowSize: 19,
            trail: 'sparks',
            trailColor: 0xffe3a0,
        },
    },
    explosion: {
        rocket: blast(38, 20, 140, 390, 0xfff0c9, flame, 0x741d32),
        grenade: blast(38, 18, 128, 350, 0xfff3d8, 0xffa63a, 0x872729),
        plasma: blast(12, 6, 70, 175, 0xffffff, 0x3650b5, 0x34468f),
        bfg: blast(60, 30, 165, 460, 0xfff4ff, 0xb45cff, 0x5b2fb0),
    },
    muzzle: {
        0: flash(blossom, 50, 80, 0.15),
        1: flash(jade, 66, 64, 0.14),
        2: flash(0xffb45e, 105, 143, 0.32),
        3: flash(ember, 82, 120, 0.24),
        4: flash(flame, 100, 160, 0.3),
        5: flash(blossom, 90, 103, 0.28),
        6: flash(steel, 70, 90, 0.17),
        7: flash(foxfire, 70, 87, 0.17),
        8: flash(pearl, 118, 180, 0.33),
    },
    rail: { core: 0xffffff, glow: 0xff7fa8, edge: 0x7a2350 },
    shaft: { core: 0xd8fffa, glow: 0x0b8f96 },
    impact: 0xffd08a,
    melee: 0xffffff,
    hit: 0xffffff,
    death: 0xffd3df,
    dust: 0xf7bccb,
    debris: 0xb9b6c8,
    scraps: [0xf7b6c8, 0xffe3ea, 0xe58aa8, 0xfbd0db],
    item: {
        health5: 0x9fdc8c,
        health25: 0xffd257,
        health50: 0xff9442,
        health100: 0x62b7ff,
        armor50: 0xffd34d,
        armor100: 0xff5c69,
        boost: 0xc07dff,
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
        smoke: 0x49405a,
        light: { radius: reach, decay, attack: 0, power: 0.135 },
    }
}
