import TUNED from './tuned.json'

export const MAX_BOTS = 7

export const DEFAULT_PARAMS = Object.freeze({
    reactionTicks: 10,
    reactionJitter: 3,
    thinkTicks: 6,

    aimMaxSpeed: 0.24,
    flickNoise: 0.14,
    flickBias: 0.04,
    trackingGain: 0.75,
    tremor: 0.004,
    aimSettle: 0.025,
    correctionDelay: 2,
    fireTolerance: 1.8,
    leadNoise: 0.35,
    triggerDelay: 2,
    fireHold: 8,

    weaponSwitchMargin: 0.25,
    weaponSwitchDelay: 6,

    goalTravel: 1,
    goalRange: 1.6,
    goalSight: 1.2,
    goalHeight: 0.5,
    goalItem: 1.4,
    goalDanger: 1,
    goalStickiness: 0.35,
    goalNoise: 0.25,
    retreatHealth: 45,
    pressureHealth: 80,

    dodgeSkill: 0.7,
    dodgeHorizon: 36,
    jukeInterval: 26,
    jukeJumpChance: 0.35,
    turnShotLead: 3,
    hopChance: 0.5,
})

const DIFFICULTY = Object.freeze({
    easy: {
        reactionTicks: 15,
        reactionJitter: 5,
        thinkTicks: 9,
        aimMaxSpeed: 0.14,
        flickNoise: 0.28,
        flickBias: 0.1,
        trackingGain: 0.45,
        tremor: 0.009,
        aimSettle: 0.05,
        correctionDelay: 4,
        triggerDelay: 5,
        fireHold: 4,
        fireTolerance: 2.4,
        leadNoise: 0.55,
        weaponSwitchDelay: 12,
        goalNoise: 0.6,
        dodgeSkill: 0.25,
        jukeJumpChance: 0.15,
        hopChance: 0.15,
    },
    medium: {},
    hard: {
        reactionTicks: 8,
        reactionJitter: 2,
        thinkTicks: 5,
        aimMaxSpeed: 0.32,
        flickNoise: 0.09,
        flickBias: 0.02,
        trackingGain: 0.9,
        tremor: 0.003,
        aimSettle: 0.018,
        correctionDelay: 1,
        triggerDelay: 1,
        fireHold: 10,
        fireTolerance: 1.4,
        leadNoise: 0.2,
        weaponSwitchDelay: 4,
        goalNoise: 0.15,
        dodgeSkill: 0.9,
        jukeJumpChance: 0.45,
        hopChance: 0.75,
    },
})

let tuned = { ...TUNED.params }

export function setTunedParams(params) {
    tuned = { ...params }
}

export function resolveParams(difficulty = 'medium', overrides = {}) {
    return { ...DEFAULT_PARAMS, ...tuned, ...(DIFFICULTY[difficulty] ?? {}), ...overrides }
}
