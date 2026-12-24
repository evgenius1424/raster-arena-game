export const PROFILES = {
    low: {
        maxLights: 6,
        maxParticles: 750,
        fx: {
            ragdoll: false,
            props: false,
            decals: false,
            lights: false,
            smoke: true,
            rain: false,
            shadows: 'simple',
        },
    },
    high: {
        maxLights: 16,
        maxParticles: 1500,
        fx: {
            ragdoll: true,
            props: true,
            decals: true,
            lights: true,
            smoke: true,
            rain: true,
            shadows: true,
        },
    },
    ultra: {
        maxLights: 24,
        maxParticles: 1500,
        fx: {
            ragdoll: true,
            props: true,
            decals: true,
            lights: true,
            smoke: true,
            rain: true,
            shadows: true,
        },
    },
}
const DEFAULT_PROFILE = 'high'

const STORAGE_KEY = 'dev.quality'
const search = globalThis.location?.search ?? ''
const overrides = parseFx(new URLSearchParams(search).get('fx'))

export const quality = { profile: '', maxLights: 0, maxParticles: 0, fx: {} }

apply(readProfile(search, globalThis.localStorage?.getItem(STORAGE_KEY)))

export function setQuality(profile) {
    if (!Object.hasOwn(PROFILES, profile)) return
    apply(profile)
    globalThis.localStorage?.setItem(STORAGE_KEY, profile)
}

// A bench run ignores the saved choice, so the URL alone says what was measured.
export function readProfile(search, stored) {
    const params = new URLSearchParams(search)
    const wanted = params.get('quality') ?? (params.has('bench') ? null : stored)
    return Object.hasOwn(PROFILES, wanted ?? '') ? wanted : DEFAULT_PROFILE
}

export function parseFx(text) {
    const flags = {}
    for (const token of (text ?? '').split(',')) {
        const match = /^([+-]?)(\w+)$/.exec(token.trim())
        if (match) flags[match[2]] = match[1] !== '-'
    }
    return flags
}

export function resolveQuality(profile, flags = {}) {
    const base = PROFILES[profile]
    return {
        profile,
        maxLights: base.maxLights,
        maxParticles: base.maxParticles,
        fx: { ...base.fx, ...flags },
    }
}

function apply(profile) {
    Object.assign(quality, resolveQuality(profile, overrides))
}
