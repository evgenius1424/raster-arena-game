import type { FxStyle, TerrainStyle, UiTokens } from '../types'

export const OFFICE_WEAPON_NAMES = [
    'Staple Remover',
    'Stapler',
    'Hole Punch',
    'Jelly Mould',
    'Water Cooler',
    'Laser Pointer',
    'Sticky Notes',
    'Power Strip',
    'Paper Jam',
]

export const OFFICE_UI: UiTokens = {
    font: '"Rajdhani", "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif',
    health: 0x7fd87a,
    armor: 0xffcf5a,
    danger: 0xff5a5c,
    boost: 0xc98aff,
    panel: 0x1b1d27,
    panelEdge: 0xe0b27a,
    text: 0xfbf3e4,
    dim: 0xaeb0ba,
    accent: 0xf0b06a,
}

const brass = 0xd8eaff,
    ember = 0xffa04a,
    string = 0xff5262,
    chord = 0xffe36a,
    ether = 0x7fd4ff

export const OFFICE_TERRAIN: TerrainStyle = {
    lava: {
        crest: '#fff2b8',
        top: '#e8982f',
        deep: '#5c2410',
        blotch: '#ffcf62',
        ember: 0xffc65a,
    },
    portals: ['#8fdcff', '#ffb27a'],
    portalFrame: '#a9adb4',
    pad: '#fbeed2',
    padBase: '#46606a',
}

export const OFFICE_FX: FxStyle = {
    mark: 0x14080c,
    projectile: {
        rocket: {
            light: light(98, 75, 0.28),
            glow: brass,
            glowSize: 14,
            trail: 'smoke',
            trailColor: brass,
        },
        grenade: { glow: 0x7be08a, glowSize: 7, trail: 'none', trailColor: brass },
        plasma: {
            light: light(60, 75, 0.16),
            glow: chord,
            glowSize: 9,
            trail: 'none',
            trailColor: chord,
        },
        bfg: {
            light: light(130, 75, 0.36),
            glow: 0xe8ffe0,
            glowSize: 20,
            trail: 'sparks',
            trailColor: brass,
        },
    },
    explosion: {
        rocket: blast(38, 20, 140, 390, 0xffffff, 0x8fd0ff, 0x3a78b0),
        grenade: blast(38, 18, 128, 350, 0xf0ffe0, 0x7be08a, 0x2f8a56),
        plasma: blast(12, 6, 70, 175, 0xfffbe2, chord, 0xb06a24),
        bfg: blast(60, 32, 170, 460, 0xfff6d8, 0xffa336, 0xb52c34),
    },
    muzzle: {
        0: flash(0xfff0c8, 46, 80, 0.13),
        1: flash(0xfff0c8, 62, 64, 0.14),
        2: flash(brass, 105, 143, 0.32),
        3: flash(ember, 80, 120, 0.22),
        4: flash(ember, 100, 160, 0.3),
        5: flash(string, 90, 103, 0.28),
        6: flash(chord, 70, 90, 0.18),
        7: flash(ether, 70, 87, 0.18),
        8: flash(ember, 118, 180, 0.33),
    },
    rail: { core: 0xfffbe8, glow: string },
    shaft: { core: 0xf0fbff, glow: 0x4ab4ff },
    impact: brass,
    melee: 0xfff0c8,
    hit: 0xffffff,
    death: 0xffe2a0,
    dust: 0xb0a8a8,
    debris: 0xd8d2c4,
    scraps: [0xfbf6ea, 0xffe36a, 0xffffff, 0x9cc8e8],
    item: {
        health5: 0x9fe8d0,
        health25: 0xff8fb0,
        health50: 0xe8b07a,
        health100: 0x3f9cff,
        armor50: 0xe8c45a,
        armor100: 0x7f9ac4,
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
        smoke: 0x6a5054,
        light: { radius: reach, decay, attack: 0, power: 0.3 },
    }
}
