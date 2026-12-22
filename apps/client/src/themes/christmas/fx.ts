import type { FxStyle, UiTokens, TerrainStyle } from '../types'

export const CHRISTMAS_WEAPON_NAMES = [
    'Candy Cane',
    'Nutcracker',
    'Cracker',
    'Gift',
    'Firework',
    'Icicle',
    'Snowballs',
    'Tinsel',
    'North Star',
]

export const CHRISTMAS_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x6fe39a,
    armor: 0xffcf5a,
    danger: 0xff5464,
    boost: 0xcf8bff,
    panel: 0x101a35,
    panelEdge: 0xb4d2ec,
    text: 0xf8fcff,
    dim: 0x8fa9cc,
    accent: 0xffd978,
}

const cherry = 0xff4a4f,
    orange = 0xff9a35,
    pine = 0x3fdc84,
    ice = 0x7fe0ff,
    snow = 0xe6f6ff,
    tinsel = 0xffd24d,
    star = 0xfff0a0

export const CHRISTMAS_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#f4fdff',
        top: '#4fc0e6',
        deep: '#123f78',
        blotch: '#d6f2ff',
        ember: 0xd8f6ff,
    },
    portals: ['#62e39b', '#ff6a5e'],
    portalFrame: '#f2bf4e',
    pad: '#ff6a5e',
    padBase: '#8f2338',
}

export const CHRISTMAS_FX: FxStyle = {
    mark: 0x150d22,
    projectile: {
        rocket: {
            light: light(96, 75, 0.27),
            glow: orange,
            glowSize: 13,
            trail: 'smoke',
            trailColor: cherry,
        },
        grenade: { glow: pine, glowSize: 6, trail: 'none', trailColor: tinsel },
        plasma: {
            light: light(62, 75, 0.16),
            glow: ice,
            glowSize: 7,
            trail: 'none',
            trailColor: snow,
        },
        bfg: {
            light: light(124, 75, 0.32),
            glow: tinsel,
            glowSize: 19,
            trail: 'sparks',
            trailColor: star,
        },
    },
    explosion: {
        rocket: blast(38, 20, 140, 390, 0xfff3d2, orange, 0xb02432),
        grenade: blast(38, 18, 128, 350, 0xf6ffd8, pine, 0x176246),
        plasma: blast(12, 6, 70, 175, 0xffffff, ice, 0x3f86bd),
        bfg: blast(60, 30, 165, 460, 0xfffce0, tinsel, 0xb5702a),
    },
    muzzle: {
        0: flash(cherry, 50, 80, 0.15),
        1: flash(0xffc875, 72, 64, 0.17),
        2: flash(0xff8cb8, 105, 143, 0.32),
        3: flash(pine, 82, 120, 0.24),
        4: flash(orange, 100, 160, 0.3),
        5: flash(0xa6d6ff, 90, 103, 0.28),
        6: flash(ice, 70, 90, 0.18),
        7: flash(tinsel, 70, 87, 0.17),
        8: flash(star, 118, 180, 0.33),
    },
    rail: { core: 0xffffff, glow: 0x74c4ff, edge: 0x173a78 },
    shaft: { core: 0xfffbe0, glow: 0xffb92e },
    impact: 0xffc875,
    melee: cherry,
    hit: 0xffffff,
    death: 0xdff1ff,
    dust: 0xeaf6ff,
    debris: 0xd9ecfb,
    scraps: [0xe8424d, 0x35b074, 0xf6c552, 0xf8fcff, 0x5fa8f0],
    item: {
        health5: 0x6fe39a,
        health25: 0xffce54,
        health50: 0xff9442,
        health100: 0x5cc4ff,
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
        smoke: 0x9db6d3,
        light: { radius: reach, decay, attack: 0, power: 0.42 },
    }
}
