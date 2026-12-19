import { Sound } from '../core/helpers'
import { activeTheme as theme } from '../themes/active'
import { showMenu } from './overlay'

const HINTS: [string, string][] = [
    ['W A S D', 'move'],
    ['Mouse', 'aim'],
    ['Click', 'fire'],
]
const PLAY_KEYS = new Set([
    'w',
    'a',
    's',
    'd',
    ' ',
    'arrowup',
    'arrowdown',
    'arrowleft',
    'arrowright',
])

export function mountTitle() {
    injectStyle()
    const strip = document.createElement('div')
    strip.className = 'rt-strip'
    strip.innerHTML = `
<div class="rt-brand">Raster Arena</div>
<div class="rt-actions">
  <button class="rt-play">Play</button>
  <button class="rt-friends">Play with friends</button>
</div>
<div class="rt-hints">${HINTS.map(([k, v]) => `<span><b>${k}</b> ${v}</span>`).join('')}</div>`
    document.body.append(strip)

    const dismiss = () => {
        if (strip.classList.contains('rt-gone')) return
        strip.classList.add('rt-gone')
        document.removeEventListener('keydown', onKey)
        setTimeout(() => strip.remove(), 400)
    }
    const onKey = (e: KeyboardEvent) => {
        if (PLAY_KEYS.has(e.key.toLowerCase()) || e.key === 'Escape') dismiss()
    }
    document.addEventListener('keydown', onKey)
    strip.querySelector('.rt-play')?.addEventListener('click', (e) => {
        e.stopPropagation()
        dismiss()
        Sound.unlock()
        document.querySelector<HTMLCanvasElement>('#game canvas')?.requestPointerLock()
    })
    strip.querySelector('.rt-friends')?.addEventListener('click', (e) => {
        e.stopPropagation()
        dismiss()
        showMenu('friends')
    })
}

function injectStyle() {
    const t = theme.ui
    const hex = (c: number) => `#${c.toString(16).padStart(6, '0')}`
    const rgba = (c: number, a: number) =>
        `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`
    const style = document.createElement('style')
    style.textContent = `
.rt-strip { position: fixed; left: 50%; bottom: 13%; transform: translateX(-50%); z-index: 25; display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 22px 34px; border-radius: 16px; background: ${rgba(t.panel, 0.82)}; border: 1px solid ${rgba(t.panelEdge, 0.25)}; font-family: ${t.font}; color: ${hex(t.text)}; animation: rt-in .4s ease-out; transition: opacity .35s, transform .35s; }
.rt-strip.rt-gone { opacity: 0; transform: translate(-50%, 12px); pointer-events: none; }
.rt-brand { font-size: 40px; font-weight: 700; letter-spacing: 10px; text-transform: uppercase; }
.rt-actions { display: flex; gap: 10px; }
.rt-actions button { font: inherit; font-size: 16px; font-weight: 700; letter-spacing: 1px; padding: 10px 22px; border-radius: 10px; cursor: pointer; color: ${hex(t.text)}; background: ${rgba(t.panelEdge, 0.08)}; border: 1px solid ${rgba(t.panelEdge, 0.3)}; }
.rt-actions .rt-play { background: ${hex(t.accent)}; color: ${hex(t.panel)}; border-color: transparent; }
.rt-actions button:hover { filter: brightness(1.15); }
.rt-hints { display: flex; gap: 18px; font-size: 13px; color: ${hex(t.dim)}; letter-spacing: 1px; }
.rt-hints b { color: ${hex(t.text)}; }
@keyframes rt-in { from { opacity: 0; transform: translate(-50%, 12px); } }
@media (prefers-reduced-motion: reduce) { .rt-strip { animation: none; transition: none; } }
`
    document.head.append(style)
}
