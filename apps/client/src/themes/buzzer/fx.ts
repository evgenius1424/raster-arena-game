import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const BUZZER_WEAPON_NAMES = [
    'Foam Finger',
    'Popcorn',
    'Air Horn',
    'Game Ball',
    'T-Shirt Cannon',
    'Telephoto',
    'Pom-Poms',
    'Cooler',
    'Last Shot',
]

export const BUZZER_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x67d884,
    armor: 0xffcf5a,
    danger: 0xff5a5c,
    boost: 0xc98aff,
    panel: 0x0d1429,
    panelEdge: 0xe8954a,
    text: 0xfff3df,
    dim: 0x9fabc9,
    accent: 0xffa352,
}

const butter = 0xffe49a,
    ember = 0xff8a34,
    flashlight = 0xcfeaff,
    glitter = 0xff8fbd,
    drink = 0xff9a3c

export const BUZZER_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#fff0a6',
        top: '#ffb62e',
        deep: '#9c4a10',
        blotch: '#ffd968',
        ember: 0xffcf5a,
    },
    portals: ['#6fd0ff', '#ff8fbd'],
    portalFrame: '#ee7a2c',
    pad: '#fff3dc',
    padBase: '#c23b46',
}

export const BUZZER_FX: FxStyle = {
    mark: 0x080b16,
    projectile: {
        rocket: {
            light: light(98, 75, 0.28),
            glow: 0xffe2b8,
            glowSize: 13,
            trail: 'smoke',
            trailColor: 0xffd8a0,
        },
        grenade: { glow: ember, glowSize: 8, trail: 'none', trailColor: ember },
        plasma: {
            light: light(60, 75, 0.16),
            glow: glitter,
            glowSize: 9,
            trail: 'none',
            trailColor: glitter,
        },
        bfg: {
            light: light(130, 75, 0.36),
            glow: ember,
            glowSize: 24,
            trail: 'sparks',
            trailColor: 0xffb04a,
        },
    },
    explosion: {
        rocket: blast(38, 20, 140, 390, 0xfff3cc, ember, 0xa8372a),
        grenade: blast(38, 18, 128, 350, 0xfff2cc, 0xff9a3a, 0x9a4420),
        plasma: blast(12, 6, 70, 175, 0xfff0f6, glitter, 0xa8326c),
        bfg: blast(60, 32, 170, 460, 0xfff6d8, 0xff8f2c, 0xb52c34),
    },
    muzzle: {
        0: flash(0xffe3a0, 46, 80, 0.13),
        1: flash(butter, 62, 64, 0.14),
        2: flash(0xe6f2ff, 105, 143, 0.3),
        3: flash(ember, 80, 120, 0.2),
        4: flash(0xffd8a0, 100, 160, 0.28),
        5: flash(flashlight, 104, 120, 0.3),
        6: flash(glitter, 70, 90, 0.18),
        7: flash(drink, 70, 87, 0.18),
        8: flash(ember, 118, 180, 0.33),
    },
    rail: { core: 0xffffff, glow: 0x86cbff },
    shaft: { core: 0xffecc8, glow: drink },
    impact: butter,
    melee: 0xffdf98,
    hit: 0xffffff,
    death: 0xffc27a,
    dust: 0xa9b2cc,
    debris: 0x6d5a52,
    scraps: [0xfbf3e2, 0xee7a2c, 0xf4bc45, 0x6f8fe0],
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
        smoke: 0x5c6480,
        light: { radius: reach, decay, attack: 0, power: 0.3 },
    }
}
