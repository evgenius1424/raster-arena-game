import { createKeyboardAim } from '../game/keyboard'
import { Sound } from '../audio/sound'

export const WeaponId = {
    GAUNTLET: 0,
    MACHINE: 1,
    SHOTGUN: 2,
    GRENADE: 3,
    ROCKET: 4,
    RAIL: 5,
    PLASMA: 6,
    SHAFT: 7,
    BFG: 8,
}

export const Utils = { trunc: Math.trunc }

export const Input = {
    keyboardAim: createKeyboardAim(),
    keyUp: false,
    keyDown: false,
    keyLeft: false,
    keyRight: false,
    aimUp: false,
    aimDown: false,
    lookLeft: false,
    lookRight: false,
    mouseX: 0,
    mouseY: 0,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    mouseDown: false,
    fireKeyDown: false,
    pointerLocked: false,
    weaponKeys: [],
    weaponScroll: 0,
    get isFiring() {
        return this.mouseDown || this.fireKeyDown
    },
}

export const Settings = createSettings()

export const MapEditor = { show() {}, setContent() {} }

export { Sound }

initInputHandlers()

function createSettings() {
    const KEY = 'aimSensitivity'
    const DEFAULT = 0.005
    const MIN = 0.005
    const MAX = 0.2

    const clamp = (v) => Math.max(MIN, Math.min(MAX, v))

    const stored = Number.parseFloat(localStorage.getItem(KEY))
    const initial = Number.isFinite(stored) ? clamp(stored) : DEFAULT

    const railDefaults = {
        width: 8,
        trailTime: 11,
        progressiveAlpha: true,
    }

    const readInt = (key, fallback) => {
        const val = Number.parseInt(localStorage.getItem(key) ?? '', 10)
        return Number.isFinite(val) ? val : fallback
    }

    const readBool = (key, fallback) => {
        const val = localStorage.getItem(key)
        if (val === null) return fallback
        return val === '1' || val === 'true'
    }

    return {
        keyboardSensitivity: Math.max(50, Math.min(200, readInt('keyboardSensitivity', 100))),
        setKeyboardSensitivity(percent) {
            this.keyboardSensitivity = Math.max(50, Math.min(200, percent))
            localStorage.setItem('keyboardSensitivity', String(this.keyboardSensitivity))
        },
        aimSensitivity: initial,
        setAimSensitivity(value) {
            this.aimSensitivity = clamp(value)
            localStorage.setItem(KEY, String(this.aimSensitivity))
            return this.aimSensitivity
        },
        railWidth: readInt('railWidth', railDefaults.width),
        railTrailTime: readInt('railTrailTime', railDefaults.trailTime),
        railProgressiveAlpha: readBool('railProgressiveAlpha', railDefaults.progressiveAlpha),
        setRailWidth(value) {
            const next = Math.max(1, Math.min(32, Math.trunc(value)))
            this.railWidth = next
            localStorage.setItem('railWidth', String(next))
            return this.railWidth
        },
        setRailTrailTime(value) {
            const next = Math.max(1, Math.min(1000, Math.trunc(value)))
            this.railTrailTime = next
            localStorage.setItem('railTrailTime', String(next))
            return this.railTrailTime
        },
        setRailProgressiveAlpha(value) {
            const next = Boolean(value)
            this.railProgressiveAlpha = next
            localStorage.setItem('railProgressiveAlpha', next ? '1' : '0')
            return this.railProgressiveAlpha
        },
    }
}

function initInputHandlers() {
    const KEY_MAP = {
        ArrowUp: 'aimUp',
        ArrowDown: 'aimDown',
        ArrowLeft: 'lookLeft',
        ArrowRight: 'lookRight',
        KeyW: 'keyUp',
        KeyS: 'keyDown',
        KeyA: 'keyLeft',
        KeyD: 'keyRight',
        Space: 'fireKeyDown',
    }

    const handleKey = (e, pressed) => {
        if (pressed && (e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented))
            return
        if (
            pressed &&
            (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))
        )
            return

        const prop = KEY_MAP[e.code]
        if (prop) {
            e.preventDefault()
            Input[prop] = pressed
            if (prop === 'aimUp' || prop === 'aimDown') {
                Input.keyboardAim.change(
                    Number(Input.aimDown) - Number(Input.aimUp),
                    performance.now(),
                )
            }
        } else if (pressed && /^(Digit[1-9]|KeyQ|KeyE|Comma|Period)$/.test(e.code)) {
            Input.weaponKeys.push(e.code)
            e.preventDefault()
        }
    }

    window.addEventListener('blur', resetInput)
    document.addEventListener('keydown', (e) => handleKey(e, true))
    document.addEventListener('keyup', (e) => handleKey(e, false))

    document.addEventListener('mousemove', (e) => {
        if (Input.pointerLocked) {
            Input.mouseDeltaX += e.movementX
            Input.mouseDeltaY += e.movementY
        } else {
            Input.mouseX = e.clientX
            Input.mouseY = e.clientY
        }
    })

    document.addEventListener('mousedown', (e) => {
        if (e.button === 0) Input.mouseDown = true
    })
    document.addEventListener('mouseup', (e) => {
        if (e.button === 0) Input.mouseDown = false
    })

    const gameRoot = document.getElementById('game')
    gameRoot?.addEventListener('contextmenu', (e) => e.preventDefault())
    gameRoot?.addEventListener(
        'wheel',
        (e) => {
            Input.weaponScroll += e.deltaY
            e.preventDefault()
        },
        { passive: false },
    )

    document.addEventListener('pointerlockchange', () => {
        const canvas = document.querySelector('#game canvas')
        Input.pointerLocked = document.pointerLockElement === canvas
        Input.mouseDeltaX = 0
        Input.mouseDeltaY = 0
    })
}

export function resetInput() {
    for (const key of [
        'keyUp',
        'keyDown',
        'keyLeft',
        'keyRight',
        'aimUp',
        'aimDown',
        'lookLeft',
        'lookRight',
        'mouseDown',
        'fireKeyDown',
    ]) {
        Input[key] = false
    }
    Input.keyboardAim.reset()
    Input.weaponKeys.length = 0
    Input.weaponScroll = 0
    Input.mouseDeltaX = Input.mouseDeltaY = 0
}
