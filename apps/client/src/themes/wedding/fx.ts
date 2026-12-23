import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const WEDDING_WEAPON_NAMES = [
    'Bouquet',
    'Almonds',
    'Rice',
    'Toaster',
    'Champagne',
    'Diamond',
    'Doves',
    'Speech',
    'Cake',
]

export const WEDDING_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x7fd87a,
    armor: 0xffcf5a,
    danger: 0xff6276,
    boost: 0xc98aff,
    panel: 0x0c1d22,
    panelEdge: 0xe6b9a0,
    text: 0xfff6ea,
    dim: 0xa7c0b8,
    accent: 0xffb3c1,
}

const fizz = 0xffdf8a,
    candle = 0xffa24a,
    facet = 0x8fdcff,
    feather = 0xfff0da,
    voice = 0xff8fb8

export const WEDDING_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#ffeec2',
        top: '#d98f3e',
        deep: '#54280f',
        blotch: '#f6c06a',
        ember: 0xffd08a,
    },
    portals: ['#ff9dc0', '#8fd8ff'],
    portalFrame: '#5f9a63',
    pad: '#fff4ea',
    padBase: '#d9798f',
}

export const WEDDING_FX: FxStyle = {
    mark: 0x5a3322,
    projectile: {
        rocket: {
            light: light(98, 75, 0.28),
            glow: fizz,
            glowSize: 14,
            trail: 'smoke',
            trailColor: fizz,
        },
        grenade: { glow: candle, glowSize: 6, trail: 'none', trailColor: fizz },
        plasma: {
            light: light(60, 75, 0.16),
            glow: feather,
            glowSize: 9,
            trail: 'none',
            trailColor: feather,
            upright: true,
        },
        bfg: {
            light: light(130, 75, 0.36),
            glow: candle,
            glowSize: 22,
            trail: 'sparks',
            trailColor: fizz,
            upright: true,
        },
    },
    explosion: {
        rocket: blast(38, 22, 140, 390, 0xfffbe6, 0xffc65c, 0xd98a3a),
        grenade: blast(38, 18, 128, 350, 0xfff4d8, 0xffa94a, 0xb8602a),
        plasma: blast(12, 7, 70, 175, 0xffffff, 0xffe3d2, 0xe89aa8),
        bfg: blast(60, 34, 170, 460, 0xfffaf0, 0xff9ab0, 0xc9405c),
    },
    muzzle: {
        0: flash(0xfff0c8, 46, 80, 0.13),
        1: flash(facet, 62, 64, 0.14),
        2: flash(fizz, 105, 143, 0.32),
        3: flash(candle, 80, 120, 0.22),
        4: flash(candle, 100, 160, 0.3),
        5: flash(facet, 90, 103, 0.28),
        6: flash(feather, 70, 90, 0.18),
        7: flash(voice, 70, 87, 0.18),
        8: flash(candle, 118, 180, 0.33),
    },
    rail: { core: 0xffffff, glow: facet },
    shaft: { core: 0xfff0f5, glow: 0xff5f98 },
    impact: fizz,
    melee: 0xfff0c8,
    hit: 0xffffff,
    death: 0xffe2a0,
    dust: 0xe9d3b4,
    debris: 0xd9a763,
    scraps: [0xffffff, 0xf7b7c6, 0xffe39a, 0xa9dcec],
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
        smoke: 0x7d7479,
        light: { radius: reach, decay, attack: 0, power: 0.3 },
    }
}
