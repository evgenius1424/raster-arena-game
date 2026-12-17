export type LegacyWave = 'sine' | 'triangle' | 'saw' | 'square' | 'noise'

export interface LegacyVoice {
    wave: LegacyWave
    freq: number
    to?: number
    attack?: number
    hold?: number
    release: number
    volume?: number
    duty?: number
    vibrato?: [number, number]
    lowpass?: number | [number, number]
    highpass?: number
    drive?: number
    crush?: number
    delay?: number
    step?: [number, number]
}

export interface LegacyPreset {
    voices: LegacyVoice[]
    gain?: number
    vary?: number
    echo?: [number, number]
    limit?: number
}

export type LegacySoundId =
    | 'melee'
    | 'meleeHit'
    | 'machine'
    | 'shotgun'
    | 'grenade'
    | 'rocket'
    | 'rail'
    | 'plasma'
    | 'shaft'
    | 'bfg'
    | 'explodeRocket'
    | 'explodeGrenade'
    | 'explodePlasma'
    | 'hit'
    | 'pain'
    | 'death'
    | 'jump'
    | 'respawn'
    | 'noAmmo'
    | 'pickupWeapon'
    | 'pickupHealth'
    | 'pickupMega'
    | 'pickupArmor'
    | 'pickupShard'
    | 'pickupPower'
    | 'matchStart'
    | 'matchEnd'
