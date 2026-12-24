import { localStore } from '../core/storage'

export interface FxFlags {
    ragdoll: boolean
    props: boolean
    decals: boolean
    lights: boolean
    smoke: boolean
    rain: boolean
    shadows: boolean | 'simple'
}

export type QualityProfile = 'low' | 'high' | 'ultra'

interface Quality {
    maxLights: number
    maxParticles: number
    fx: FxFlags
}

export const PROFILES: Record<QualityProfile, Quality> = {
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

export const quality = resolveQuality(
    readProfile(search, localStore.getItem(STORAGE_KEY)),
    overrides,
)

export function setQuality(profile: string) {
    if (!isProfile(profile)) return
    apply(profile)
    localStore.setItem(STORAGE_KEY, profile)
}

// A bench run ignores the saved choice, so the URL alone says what was measured.
export function readProfile(search: string, stored: string | null | undefined) {
    const params = new URLSearchParams(search)
    const wanted = params.get('quality') ?? (params.has('bench') ? null : stored)
    return wanted && isProfile(wanted) ? wanted : DEFAULT_PROFILE
}

export function parseFx(text: string | null): Partial<FxFlags> {
    const flags: Record<string, boolean> = {}
    for (const token of (text ?? '').split(',')) {
        const match = /^([+-]?)(\w+)$/.exec(token.trim())
        if (match) flags[match[2]] = match[1] !== '-'
    }
    return flags
}

export function resolveQuality(profile: QualityProfile, flags: Partial<FxFlags> = {}) {
    const base = PROFILES[profile]
    return {
        profile,
        maxLights: base.maxLights,
        maxParticles: base.maxParticles,
        fx: { ...base.fx, ...flags },
    }
}

function apply(profile: QualityProfile) {
    Object.assign(quality, resolveQuality(profile, overrides))
}

function isProfile(name: string): name is QualityProfile {
    return Object.hasOwn(PROFILES, name)
}
