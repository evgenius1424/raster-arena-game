import { createKeyboardAim } from '../game/keyboard'

const WEAPON_STEP_KEYS: Record<string, number> = Object.freeze({
    KeyQ: -1,
    KeyE: 1,
    Slash: -1,
    ShiftRight: 1,
    PageUp: -1,
    PageDown: 1,
})

const HELD_INPUTS = [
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
] as const

type HeldInput = (typeof HELD_INPUTS)[number]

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
    weaponSwitch: -1,
    weaponScroll: 0,
    get isFiring() {
        return this.mouseDown || this.fireKeyDown
    },
}

initInputHandlers()

export function resetInput() {
    for (const key of HELD_INPUTS) Input[key] = false
    Input.keyboardAim.reset()
    Input.weaponSwitch = -1
    Input.weaponScroll = 0
    Input.mouseDeltaX = 0
    Input.mouseDeltaY = 0
}

function initInputHandlers() {
    const KEY_MAP: Record<string, HeldInput> = {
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

    const handleKey = (e: KeyboardEvent, pressed: boolean) => {
        if (pressed && (e.repeat || e.metaKey || e.ctrlKey || e.altKey)) return
        if (
            pressed &&
            ((e.target as HTMLElement).isContentEditable ||
                /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName))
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
            return
        }

        const step = WEAPON_STEP_KEYS[e.code]
        if (step) {
            e.preventDefault()
            if (pressed) Input.weaponScroll += step
            return
        }

        if (pressed && e.keyCode >= 49 && e.keyCode <= 57) {
            Input.weaponSwitch = e.keyCode - 49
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
