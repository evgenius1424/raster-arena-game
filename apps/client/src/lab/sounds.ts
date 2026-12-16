import { SAMPLE_RATE, renderPreset } from '../audio/synth'
import type { SoundId, ThemePack } from '../themes'

const W = 150
const H = 44

let ctx: AudioContext | null = null

export function soundCards(theme: ThemePack): HTMLElement[] {
    return (Object.keys(theme.sound) as SoundId[]).map((id) =>
        card(id, renderPreset(theme.sound[id])),
    )
}

function card(id: SoundId, data: Float32Array) {
    const button = document.createElement('button')
    button.className = 'sound'
    button.title = `${(data.length / SAMPLE_RATE).toFixed(2)} s`
    button.append(waveform(data), label(id))
    button.onclick = () => play(data)
    return button
}

function play(data: Float32Array) {
    ctx ??= new AudioContext({ sampleRate: SAMPLE_RATE })
    void ctx.resume()
    const buffer = ctx.createBuffer(1, data.length, SAMPLE_RATE)
    buffer.copyToChannel(data as Float32Array<ArrayBuffer>, 0)
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start()
}

function waveform(data: Float32Array) {
    const canvas = document.createElement('canvas')
    const dpr = devicePixelRatio || 1
    canvas.width = W * dpr
    canvas.height = H * dpr
    canvas.style.width = `${W}px`
    const g = canvas.getContext('2d') as CanvasRenderingContext2D
    g.scale(dpr, dpr)
    g.fillStyle = '#7ab8ff'
    const span = Math.max(1, Math.ceil(data.length / W))
    for (let x = 0; x < W; x++) {
        let peak = 0
        for (let i = x * span; i < Math.min(data.length, (x + 1) * span); i++)
            peak = Math.max(peak, Math.abs(data[i]!))
        const h = Math.max(0.5, peak * (H - 4))
        g.fillRect(x, H / 2 - h / 2, 1, h)
    }
    return canvas
}

function label(text: string) {
    const span = document.createElement('span')
    span.textContent = text
    return span
}
