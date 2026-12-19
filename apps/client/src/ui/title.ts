import { Sound } from '../core/helpers'
import { showMenu } from './overlay'

const HINTS: [string, string][] = [
    ['W A S D', 'move'],
    ['Mouse', 'aim'],
    ['Click', 'fire'],
    ['Esc', 'menu'],
    ['F', 'fullscreen'],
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
        document.removeEventListener('keydown', onKey, true)
        setTimeout(() => strip.remove(), 400)
    }
    const onKey = (e: KeyboardEvent) => {
        const key = e.key.toLowerCase()
        if (key === 'arrowleft' || key === 'arrowright') {
            e.preventDefault()
            e.stopImmediatePropagation()
            const target = key === 'arrowleft' ? play : friends
            target?.focus()
            return
        }
        if (key === 'enter' || key === 'tab' || e.metaKey || e.ctrlKey || e.altKey) return
        if (PLAY_KEYS.has(key) || key.length === 1 || e.key === 'Escape') dismiss()
    }
    document.addEventListener('keydown', onKey, true)
    const play = strip.querySelector<HTMLButtonElement>('.rt-play')
    const friends = strip.querySelector<HTMLButtonElement>('.rt-friends')
    requestAnimationFrame(() => play?.focus({ preventScroll: true }))
    for (const b of [play, friends]) b?.addEventListener('mouseenter', () => b.focus())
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
    const style = document.createElement('style')
    style.textContent = `
.rt-strip { position: fixed; left: 50%; bottom: 12%; transform: translateX(-50%); z-index: 25; display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 26px 36px 18px; border-radius: 14px; background: rgba(17, 18, 21, 0.9); border: 1px solid rgba(255, 255, 255, 0.08); box-shadow: 0 30px 90px rgba(0, 0, 0, 0.55); backdrop-filter: blur(10px); font-family: Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #ededf0; -webkit-font-smoothing: antialiased; animation: rt-in .4s ease-out; transition: opacity .35s, transform .35s; }
.rt-strip.rt-gone { opacity: 0; transform: translate(-50%, 12px); pointer-events: none; }
.rt-brand { font-size: 34px; font-weight: 800; letter-spacing: 11px; text-transform: uppercase; }
.rt-actions { display: flex; gap: 8px; }
.rt-actions button { font: inherit; font-size: 15px; font-weight: 600; padding: 11px 24px; border-radius: 9px; color: #ededf0; background: rgba(255, 255, 255, 0.035); border: 1px solid rgba(255, 255, 255, 0.08); outline: none; transition: background .12s, border-color .12s; }
.rt-actions button:hover, .rt-actions button:focus { background: rgba(255, 255, 255, 0.09); border-color: rgba(255, 255, 255, 0.32); }
.rt-actions button:focus { box-shadow: 0 0 0 2px #0e0f11, 0 0 0 4px #ededf0; }
.rt-actions .rt-play { background: #ededf0; color: #0e0f11; border-color: transparent; font-weight: 700; }
.rt-actions .rt-play:hover, .rt-actions .rt-play:focus { background: #fff; }
.rt-hints { display: flex; gap: 16px; padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, 0.08); font-size: 12px; color: #8e929b; }
.rt-hints b { display: inline-block; padding: 1px 6px; margin-right: 3px; border-radius: 4px; border: 1px solid rgba(255, 255, 255, 0.32); color: #ededf0; font-size: 11px; font-weight: 600; }
@keyframes rt-in { from { opacity: 0; transform: translate(-50%, 12px); } }
@media (prefers-reduced-motion: reduce) { .rt-strip { animation: none; transition: none; } }
`
    document.head.append(style)
}
