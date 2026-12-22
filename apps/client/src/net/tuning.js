const MIX = 0.35
const BASE = {
    interpBaseSnapshots: 2.25,
    interpRttFactor: 0.25,
    interpJitterFactor: 2.0,
    interpMinMs: 40,
    interpMaxMs: 180,
    maxExtrapolationMs: 90,
    interpUnderrunBoostMaxMs: 70,
    interpUnderrunGain: 0.35,
    interpUnderrunDecay: 0.9,
    reconcileDeadzoneUnits: 0.35,
}
const PROFILES = {
    stable: {
        ...BASE,
        interpBaseSnapshots: 2.9,
        interpRttFactor: 0.33,
        interpJitterFactor: 3.2,
        interpMinMs: 55,
        interpMaxMs: 230,
        maxExtrapolationMs: 70,
        interpUnderrunBoostMaxMs: 110,
        interpUnderrunGain: 0.45,
        interpUnderrunDecay: 0.94,
    },
    balanced: BASE,
    aggressive: {
        ...BASE,
        interpBaseSnapshots: 1.7,
        interpRttFactor: 0.17,
        interpJitterFactor: 1.35,
        interpMinMs: 28,
        interpMaxMs: 130,
        maxExtrapolationMs: 120,
        interpUnderrunBoostMaxMs: 45,
        interpUnderrunGain: 0.28,
        interpUnderrunDecay: 0.86,
    },
}

export const TUNING_PROFILES = Object.keys(PROFILES)
export const DEFAULT_TUNING_PROFILE = 'balanced'

export function tuningFor(profile) {
    return { ...PROFILES[profile] }
}

export function chooseProfile(link) {
    if (
        link.extrapolationMs > 12 ||
        link.jitterMs > 18 ||
        link.underrunBoostMs > 18 ||
        link.staleSnapshots > 2 ||
        link.unackedInputs > 6
    ) {
        return 'stable'
    }
    const mild =
        link.extrapolationMs > 2 ||
        link.jitterMs > 8 ||
        link.underrunBoostMs > 6 ||
        link.correctionErrorUnits > 8 ||
        link.unackedInputs > 3
    return mild ? 'balanced' : 'aggressive'
}

export function adaptTuning(tuning, profile, link) {
    const target = tuningFor(profile)
    target.reconcileDeadzoneUnits = clamp(
        0.35 + link.jitterMs * 0.02 + link.correctionErrorUnits * 0.015,
        0.3,
        profile === 'stable' ? 1.2 : 0.8,
    )
    target.interpBaseSnapshots = clamp(
        target.interpBaseSnapshots + link.jitterMs / 25 + link.extrapolationMs / 40,
        1.5,
        3.5,
    )
    target.interpMinMs = clamp(
        target.interpMinMs + link.jitterMs * 0.6 + link.extrapolationMs * 0.5,
        25,
        120,
    )
    const next = {}
    for (const key in target) next[key] = tuning[key] + (target[key] - tuning[key]) * MIX
    return next
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value))
}
