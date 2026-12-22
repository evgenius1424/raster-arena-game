import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const FOLKLORE_WEAPON_NAMES = [
    'Mace',
    'Rattle',
    'Samovar',
    'Kolobok',
    'Gorynych',
    'Needle',
    'Gusli',
    'Lantern',
    'Firebird',
]

export const FOLKLORE_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x7fd87a,
    armor: 0xffcf5a,
    danger: 0xff5a4c,
    boost: 0xc98aff,
    panel: 0x140c11,
    panelEdge: 0xd9a441,
    text: 0xfff3dc,
    dim: 0xb59d86,
    accent: 0xf4b63f,
}

const flame = 0xff7a2a,
    gold = 0xffc24a,
    honey = 0xffa83c,
    ice = 0x8fe4ff,
    string = 0x3fe0d0,
    skull = 0x4dff9c,
    ember = 0xff5a38

export const FOLKLORE_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#ffe28a',
        top: '#ec5a24',
        deep: '#5a1018',
        blotch: '#ffae3c',
        ember: 0xff9a3c,
    },
    portals: ['#3fe0d0', '#ffb13c'],
    portalFrame: '#c08a2e',
    pad: '#ffcf4a',
    padBase: '#8e2a24',
}

export const FOLKLORE_FX: FxStyle = {
    mark: 0x120a0c,
    projectile: {
        rocket: {
            light: light(100, 75, 0.3),
            glow: flame,
            glowSize: 15,
            trail: 'smoke',
            trailColor: honey,
        },
        grenade: { glow: honey, glowSize: 6, trail: 'none', trailColor: gold },
        plasma: {
            light: light(62, 75, 0.17),
            glow: string,
            glowSize: 9,
            trail: 'none',
            trailColor: string,
        },
        bfg: {
            light: light(130, 75, 0.36),
            glow: gold,
            glowSize: 22,
            trail: 'sparks',
            trailColor: 0xffd76a,
        },
    },
    explosion: {
        rocket: blast(38, 20, 140, 390, 0xfff0b8, flame, 0xb3261e),
        grenade: blast(38, 18, 128, 350, 0xfff2cc, honey, 0xa8481c),
        plasma: blast(12, 6, 70, 175, 0xeafffa, string, 0x116a72),
        bfg: blast(60, 32, 170, 460, 0xfff6cc, 0xffa62e, 0xc22f1c),
    },
    muzzle: {
        0: flash(gold, 50, 80, 0.15),
        1: flash(gold, 66, 64, 0.15),
        2: flash(honey, 105, 143, 0.32),
        3: flash(honey, 82, 120, 0.24),
        4: flash(flame, 100, 160, 0.3),
        5: flash(ice, 90, 103, 0.28),
        6: flash(string, 70, 90, 0.18),
        7: flash(skull, 70, 87, 0.18),
        8: flash(ember, 118, 180, 0.33),
    },
    rail: { core: 0xffffff, glow: 0x6fd6ff },
    shaft: { core: 0xe6fff0, glow: 0x22c26c },
    impact: gold,
    melee: 0xffe9a6,
    hit: 0xffffff,
    death: 0xffcf6a,
    dust: 0xc7a06a,
    debris: 0xb98552,
    scraps: [0xffc34a, 0xe2571f, 0xffe59a, 0xc8372a],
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
        smoke: 0x6a5550,
        light: { radius: reach, decay, attack: 0, power: 0.3 },
    }
}
