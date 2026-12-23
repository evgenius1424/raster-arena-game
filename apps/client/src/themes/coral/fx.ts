import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const CORAL_WEAPON_NAMES = [
    'Trident',
    'Pistol Shrimp',
    'Pufferfish',
    'Urchin',
    'Swordfish',
    'Narwhal',
    'Conch',
    'Eel',
    'Kraken',
]

export const CORAL_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0xee7560,
    armor: 0xf7ca5c,
    danger: 0xff4f64,
    boost: 0xb99aee,
    panel: 0x0b2740,
    panelEdge: 0xf0c25c,
    text: 0xfff6e6,
    dim: 0x9ec7d3,
    accent: 0x63e0d2,
}

const foam = 0xd8fbff,
    peach = 0xffb08a,
    violet = 0xa893e0,
    spark = 0xd9ec7c,
    ink = 0xb478c8

export const CORAL_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#ffe3a6',
        top: '#dd7a34',
        deep: '#4a1a1c',
        blotch: '#ffb45e',
        ember: 0xffb45e,
    },
    portals: ['#7fe0d2', '#f0b060'],
    portalFrame: '#d3a552',
    pad: '#7fe0d2',
    padBase: '#7f8a64',
}

export const CORAL_FX: FxStyle = {
    mark: 0x12304a,
    projectile: {
        rocket: {
            light: light(98, 75, 0.26),
            glow: 0xbfeaff,
            glowSize: 13,
            trail: 'smoke',
            trailColor: 0xe6fbff,
            upright: true,
        },
        grenade: { glow: violet, glowSize: 9, trail: 'none', trailColor: violet },
        plasma: {
            light: light(60, 75, 0.15),
            glow: 0x9ce6e8,
            glowSize: 9,
            trail: 'none',
            trailColor: 0x9ce6e8,
        },
        bfg: {
            light: light(130, 75, 0.34),
            glow: ink,
            glowSize: 24,
            trail: 'sparks',
            trailColor: 0xd3a0c4,
            upright: true,
        },
    },
    explosion: {
        rocket: blast(38, 20, 140, 390, 0xfffbe8, 0xffbe78, 0xb8563f),
        grenade: blast(38, 18, 128, 350, 0xf9f4ff, 0xb8a4e6, 0x64509c),
        plasma: blast(12, 6, 70, 175, 0xffffff, 0x9ce6e8, 0x2f93b8),
        bfg: blast(60, 32, 170, 460, 0xfff2f4, 0xcf90c4, 0x6a3568),
    },
    muzzle: {
        0: flash(0xffe9a8, 46, 80, 0.13),
        1: flash(foam, 62, 64, 0.14),
        2: flash(0xffe08a, 105, 143, 0.28),
        3: flash(violet, 80, 120, 0.2),
        4: flash(peach, 100, 160, 0.26),
        5: flash(foam, 104, 120, 0.28),
        6: flash(0x9ce6e8, 70, 90, 0.18),
        7: flash(spark, 70, 87, 0.18),
        8: flash(ink, 118, 180, 0.32),
    },
    rail: { core: 0xffffff, glow: 0xffdf9c },
    shaft: { core: 0xffffe6, glow: spark },
    impact: foam,
    melee: 0xffe9a8,
    hit: 0xffffff,
    death: 0xe8fdff,
    dust: 0xcfcab0,
    debris: 0x8f9a8c,
    solid: true,
    scraps: [0x9c4b47, 0xe9e4d0, 0x6fb0aa, 0xd3a552],
    item: {
        health5: 0xe08a62,
        health25: 0x4fc0a8,
        health50: 0xe0a450,
        health100: 0x5fa8c8,
        armor50: 0xd9b25a,
        armor100: 0xd8544c,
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
        smoke: 0xb9e4ec,
        light: { radius: reach, decay, attack: 0, power: 0.28 },
    }
}
