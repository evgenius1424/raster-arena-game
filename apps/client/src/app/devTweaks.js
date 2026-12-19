import { Settings } from '../core/helpers'
import { Physics } from '../game/physics'
import { Render } from '../render'
import { isShakeEnabled, setShakeEnabled } from '../render/camera'

const TICK_RATES = ['50', '60', '125']
const AUTOPILOT_LEVELS = ['off', 'easy', 'medium', 'hard']

export function devSections({ network, autopilot, setAutopilot, netStats, setNetStats }) {
    const offline = () => !network.isActive()
    return [
        {
            title: 'Performance',
            controls: [
                toggle('FPS meter', Render.isFpsMeterVisible, Render.setFpsMeterVisible),
                toggle('Network stats', netStats, setNetStats, 'Shows while online'),
            ],
        },
        {
            title: 'Simulation',
            visible: offline,
            controls: [
                choice(
                    'Tick rate (Hz)',
                    TICK_RATES,
                    () => String(Math.round(1000 / Physics.getFrameMs())),
                    (hz) => Physics.setTickRateHz(Number(hz)),
                ),
                choice('Autopilot', AUTOPILOT_LEVELS, autopilot, setAutopilot),
            ],
        },
        {
            title: 'Feel',
            controls: [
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
                choice('Autopilot', AUTOPILOT_LEVELS, autopilot, setAutopilot),
                toggle(
                    'Adaptive tuning',
                    () => network.isAutoTuneEnabled(),
                    (v) => network.setAutoTuneEnabled(v),
                ),
                choice(
                    'Profile',
                    network.getTuningProfiles(),
                    () => network.getCurrentTuningProfile(),
                    (name) => network.applyTuningProfile(name),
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
