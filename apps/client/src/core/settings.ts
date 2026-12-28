import { DEFAULT_LEVEL, isLevel } from '../bot/levels'
import { PickupSwitch, type PickupMode } from '../game/weaponChoice'
import { localStore } from './storage'

export const Settings = createSettings()

function createSettings() {
    const KEY = 'aimSensitivity'
    const DEFAULT = 0.005
    const MIN = 0.005
    const MAX = 0.2

    const clamp = (v: number) => Math.max(MIN, Math.min(MAX, v))

    const stored = Number.parseFloat(localStore.getItem(KEY)!)
    const initial = Number.isFinite(stored) ? clamp(stored) : DEFAULT

    const railDefaults = {
        width: 8,
        trailTime: 11,
        progressiveAlpha: true,
    }

    const readInt = (key: string, fallback: number) => {
        const val = Number.parseInt(localStore.getItem(key) ?? '', 10)
        return Number.isFinite(val) ? val : fallback
    }

    const readBool = (key: string, fallback: boolean) => {
        const val = localStore.getItem(key)
        if (val === null) return fallback
        return val === '1' || val === 'true'
    }

    const storedPickup = localStore.getItem('weaponPickupSwitch')
    const storedLevel = localStore.getItem('botLevel')
    const pickupModes = Object.values(PickupSwitch)

    return {
        keyboardSensitivity: Math.max(50, Math.min(200, readInt('keyboardSensitivity', 100))),
        setKeyboardSensitivity(percent: number) {
            this.keyboardSensitivity = Math.max(50, Math.min(200, percent))
            localStore.setItem('keyboardSensitivity', String(this.keyboardSensitivity))
            return this.keyboardSensitivity
        },
        showNames: readBool('showNames', true),
        setShowNames(value: boolean) {
            this.showNames = value
            localStore.setItem('showNames', value ? '1' : '0')
            return value
        },
        showScoreBar: readBool('showScoreBar', true),
        setShowScoreBar(value: boolean) {
            this.showScoreBar = value
            localStore.setItem('showScoreBar', value ? '1' : '0')
            return value
        },
        botLevel: isLevel(storedLevel) ? storedLevel : DEFAULT_LEVEL,
        setBotLevel(value: string) {
            this.botLevel = value
            localStore.setItem('botLevel', value)
            return value
        },
        aimSensitivity: initial,
        pickupSwitch: pickupModes.find((mode) => mode === storedPickup) ?? PickupSwitch.BETTER,
        setPickupSwitch(value: PickupMode) {
            if (!pickupModes.includes(value)) return this.pickupSwitch
            this.pickupSwitch = value
            localStore.setItem('weaponPickupSwitch', value)
            return this.pickupSwitch
        },
        setAimSensitivity(value: number) {
            this.aimSensitivity = clamp(value)
            localStore.setItem(KEY, String(this.aimSensitivity))
            return this.aimSensitivity
        },
        railWidth: readInt('railWidth', railDefaults.width),
        railTrailTime: readInt('railTrailTime', railDefaults.trailTime),
        railProgressiveAlpha: readBool('railProgressiveAlpha', railDefaults.progressiveAlpha),
        setRailWidth(value: number) {
            const next = Math.max(1, Math.min(32, Math.trunc(value)))
            this.railWidth = next
            localStore.setItem('railWidth', String(next))
            return this.railWidth
        },
        setRailTrailTime(value: number) {
            const next = Math.max(1, Math.min(1000, Math.trunc(value)))
            this.railTrailTime = next
            localStore.setItem('railTrailTime', String(next))
            return this.railTrailTime
        },
        setRailProgressiveAlpha(value: boolean) {
            const next = Boolean(value)
            this.railProgressiveAlpha = next
            localStore.setItem('railProgressiveAlpha', next ? '1' : '0')
            return this.railProgressiveAlpha
        },
    }
}
