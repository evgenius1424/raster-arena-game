import { LEVELS } from '../bot/levels'
import { Settings } from '../core/settings'
import { Render } from '../render'
import { TUNING_PROFILES } from '../net/tuning'
import { PROFILES, quality, setQuality } from '../render/quality'
import { isShakeEnabled, setShakeEnabled } from '../render/camera'

const AUTOPILOT_LEVELS = ['off', ...LEVELS.map((level) => level.id)]

export function devSections({ network, autopilot, setAutopilot, netStats, setNetStats }) {
    return [
        {
            title: 'Performance',
            controls: [
                choice('Quality', Object.keys(PROFILES), () => quality.profile, setQuality),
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

function toggle(label, get, set, hint) {
    return { kind: 'toggle', label, get, set, hint }
}

function choice(label, options, get, set) {
    return { kind: 'choice', label, options, get, set }
}

function slider(label, range, get, set) {
    return { kind: 'slider', label, ...range, get, set }
}
