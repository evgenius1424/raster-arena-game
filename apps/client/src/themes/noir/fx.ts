import type { FxStyle, UiTokens, TerrainStyle } from '../types'
export const NOIR_WEAPON_NAMES = [
    'Cane',
    'Typewriter',
    'Sawn-off',
    'Cocktail',
    'Stovepipe',
    'Longshot',
    'Flashbulb',
    'Livewire',
    'Blackout',
]
export const NOIR_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x78eb76,
    armor: 0xffce54,
    danger: 0xff5362,
    boost: 0xb884ed,
    panel: 0x14161b,
    panelEdge: 0xadb7bc,
    text: 0xf3efe4,
    dim: 0x828995,
    accent: 0xf1d6a5,
}

const orange = 0xff7928,
    ember = 0xff5026,
    ice = 0x65caff,
    jade = 0x38df84,
    violet = 0xae72ff,
    gold = 0xffdf97
export const NOIR_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#f2ffff',
        top: '#3f8fb0',
        deep: '#0d1c2c',
        blotch: '#081320',
        ember: 0x9fe8ff,
    },
    portals: ['#ffdf97', '#ff5362'],
    portalFrame: '#2b2f38',
    pad: '#f1d6a5',
    padBase: '#383d46',
}

export const NOIR_FX: FxStyle = {
    mark: 0x01040a,
    projectile: {
        rocket: {
            light: light(90, 75, 0.21),
            glow: orange,
            glowSize: 13,
            trail: 'smoke',
            trailColor: orange,
        },
        grenade: { glow: ember, glowSize: 5, trail: 'smoke', trailColor: 0xdb3c17 },
        plasma: {
            light: light(69, 75, 0.16),
            glow: ice,
            glowSize: 7,
            trail: 'sparks',
            trailColor: 0x388ee4,
        },
        bfg: {
            light: light(112, 75, 0.24),
            glow: jade,
            glowSize: 17,
            trail: 'sparks',
            trailColor: 0x1acd71,
        },
    },
    explosion: {
        rocket: blast(38, 18, 133, 390, 0xffefd1, orange, 0x972d12),
        grenade: blast(38, 16, 122, 350, 0xffd686, ember, 0x802313),
        plasma: blast(12, 6, 70, 175, 0xf1fbff, ice, 0x18477d),
        bfg: blast(60, 28, 158, 460, 0xeaffec, jade, 0x104433),
    },
    muzzle: {
        0: flash(0xd39a48, 55, 80, 0.15),
        1: flash(0xffcb71, 70, 64, 0.13),
        2: flash(0xffa15b, 105, 143, 0.3),
        3: flash(ember, 82, 120, 0.21),
        4: flash(orange, 98, 160, 0.25),
        5: flash(gold, 88, 103, 0.24),
        6: flash(ice, 70, 90, 0.16),
        7: flash(violet, 70, 87, 0.12),
        8: flash(jade, 118, 180, 0.29),
    },
    rail: { core: gold, glow: 0xd9a450, edge: 0x312318 },
    shaft: { core: 0xf2eaff, glow: violet },
    impact: 0xffcb71,
    melee: 0xd39a48,
    hit: 0xffca79,
    death: 0x525762,
    dust: 0x5b6069,
    debris: 0x434954,
    item: {
        health5: 0x78eb76,
        health25: 0xffce54,
        health50: 0xff893d,
        health100: 0x48bdff,
        armor50: 0xffd34d,
        armor100: 0xff5362,
        boost: 0xad69ed,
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
        smoke: 0x363841,
        light: { radius: reach, decay, attack: 0, power: 0.33 },
    }
}
