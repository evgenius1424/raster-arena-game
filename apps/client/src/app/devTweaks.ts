import { LEVELS } from '../bot/levels'
import { Settings } from '../core/settings'
import { Render } from '../render'
import { TUNING_PROFILES } from '../net/tuning'
import { PROFILES, quality, setQuality, type QualityProfile } from '../render/quality'
import type { NetworkClient } from '../net/client'
import type { Control, DevSection } from '../ui/devPanel'
import { isShakeEnabled, setShakeEnabled } from '../render/camera'

interface DevHooks {
    network: NetworkClient
    autopilot(): string
    setAutopilot(level: string): void
    netStats(): boolean
    setNetStats(enabled: boolean): void
}

const AUTOPILOT_LEVELS = ['off', ...LEVELS.map((level) => level.id)]

export function devSections({
    network,
    autopilot,
    setAutopilot,
    netStats,
    setNetStats,
}: DevHooks): DevSection[] {
    return [
        {
            title: 'Performance',
            controls: [
                choice(
                    'Quality',
                    Object.keys(PROFILES) as QualityProfile[],
                    () => quality.profile,
                    setQuality,
                ),
                toggle('FPS meter', Render.isFpsMeterVisible, Render.setFpsMeterVisible),
                toggle('Network stats', netStats, setNetStats, 'Shows while online'),
            ],
        },
        {
            title: 'Play',
            controls: [
                choice('Autopilot', AUTOPILOT_LEVELS, autopilot, setAutopilot),
                toggle('Screen shake', isShakeEnabled, setShakeEnabled),
                slider(
                    'Aim sensitivity',
                    { min: 0.005, max: 0.2, step: 0.005 },
                    () => Settings.aimSensitivity,
                    (v) => Settings.setAimSensitivity(v),
                ),
            ],
        },
        {
            title: 'Rail beam',
            controls: [
                slider(
                    'Width',
                    { min: 2, max: 32, step: 1 },
                    () => Settings.railWidth,
                    (v) => Settings.setRailWidth(v),
                ),
                slider(
                    'Trail (ticks)',
                    { min: 12, max: 120, step: 1 },
                    () => Math.max(12, Settings.railTrailTime),
                    (v) => Settings.setRailTrailTime(v),
                ),
                toggle(
                    'Linear fade',
                    () => Settings.railProgressiveAlpha,
                    (v) => Settings.setRailProgressiveAlpha(v),
                ),
            ],
        },
        {
            title: 'Network',
            visible: () => network.isActive(),
            controls: [
                toggle(
                    'Adaptive tuning',
                    () => network.playback.autoTune,
                    (v) => network.playback.setAutoTune(v),
                ),
                choice(
                    'Profile',
                    TUNING_PROFILES,
                    () => network.playback.profile,
                    (name) => network.playback.setProfile(name),
                ),
            ],
        },
    ]
}

function toggle(
    label: string,
    get: () => boolean,
    set: (value: boolean) => void,
    hint?: string,
): Control {
    return { kind: 'toggle', label, get, set, hint }
}

function choice<T extends string>(
    label: string,
    options: T[],
    get: () => T,
    set: (value: T) => void,
): Control {
    return { kind: 'choice', label, options, get, set: (value) => set(value as T) }
}

function slider(
    label: string,
    range: { min: number; max: number; step: number },
    get: () => number,
    set: (value: number) => void,
): Control {
    return { kind: 'slider', label, ...range, get, set }
}
