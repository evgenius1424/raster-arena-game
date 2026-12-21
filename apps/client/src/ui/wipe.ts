import './wipe.css'

const current = { frame: null as HTMLElement | null }

export async function wipe<T>(frame: HTMLCanvasElement, change: () => T | Promise<T>): Promise<T> {
    current.frame?.remove()
    current.frame = frame
    frame.className = 'wipe'
    document.getElementById('game')?.append(frame)
    try {
        return await change()
    } finally {
        frame.addEventListener('animationend', () => frame.remove())
        requestAnimationFrame(() => frame.classList.add('wipe-out'))
    }
}
