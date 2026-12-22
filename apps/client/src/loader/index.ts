const FADE_MS = 600
const QUICK_FADE_MS = 200

export function hideLoader() {
    const loader = document.getElementById('loader')
    const scene = loader?.querySelector<HTMLElement>('.loader-scene')
    if (!loader || !scene) return
    const { opacity } = getComputedStyle(scene)
    const seen = Number(opacity) > 0
    scene.style.opacity = opacity
    scene.style.animation = 'none'
    loader.style.pointerEvents = 'none'
    document.documentElement.classList.toggle('after-loader', seen)
    loader
        .animate(
            { opacity: [1, 0] },
            { duration: seen ? FADE_MS : QUICK_FADE_MS, easing: 'ease', fill: 'forwards' },
        )
        .addEventListener('finish', () => loader.remove())
}

export function failLoader() {
    const message = document.querySelector('#loader p')
    if (message) message.textContent = 'The game could not start. Reload the page to try again.'
}
