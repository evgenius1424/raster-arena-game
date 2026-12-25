import { setClock } from '../render/clock'
import { isKey } from '../ui/keys'

type Remote = { speed: number; paused: boolean; steps: number }

const STEP_MS = 1000 / 60
const MAX_FRAME_MS = 100

const lab = { speed: 1, paused: false, steps: 0, time: 1000, last: 0 }
const listeners = new Set<() => void>()
let remote: () => Remote | undefined = () => undefined

setClock(labTime)
window.addEventListener('keydown', onLabKey)

export function advanceLabTime(realNow: number) {
    const dt = lab.last ? Math.min(MAX_FRAME_MS, realNow - lab.last) : 0
    lab.last = realNow
    lab.time += lab.paused ? lab.steps * STEP_MS : dt * lab.speed
    lab.steps = 0
    return lab.time
}

export function labTime() {
    return lab.time
}

export function controlRemote(find: () => Remote | undefined) {
    remote = find
    syncRemote()
}

export function syncRemote() {
    const target = remote()
    if (target) Object.assign(target, { speed: lab.speed, paused: lab.paused })
}

export function timeControls() {
    const label = document.createElement('label')
    const speed = document.createElement('input')
    Object.assign(speed, { type: 'range', min: '0.1', max: '1', step: '0.1' })
    speed.oninput = () => change({ speed: Number(speed.value) })
    speed.onchange = () => speed.blur()
    const readout = document.createElement('span')
    const pause = document.createElement('button')
    pause.onclick = () => change({ paused: !lab.paused })
    const step = document.createElement('button')
    step.textContent = 'step (.)'
    step.onclick = stepFrame
    const sync = () => {
        speed.value = String(lab.speed)
        readout.textContent = `${lab.speed.toFixed(1)}x`
        pause.textContent = lab.paused ? 'play (p)' : 'pause (p)'
    }
    listeners.clear()
    listeners.add(sync)
    sync()
    label.append('speed', speed, readout, pause, step)
    return label
}

export function onLabKey(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null
    const typing = target?.tagName === 'INPUT' && (target as HTMLInputElement).type !== 'range'
    if (typing || event.metaKey || event.ctrlKey || event.altKey) return
    if (isKey(event, 'p')) change({ paused: !lab.paused })
    else if (event.code === 'Period') stepFrame()
}

function stepFrame() {
    change({ paused: true })
    lab.steps++
    const target = remote()
    if (target) target.steps++
}

function change(values: { speed?: number; paused?: boolean }) {
    Object.assign(lab, values)
    syncRemote()
    for (const fn of listeners) fn()
}
