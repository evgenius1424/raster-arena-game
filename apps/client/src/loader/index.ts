const FADE_MS = 500

export function hideLoader() {
    const loader = document.getElementById('loader')
    loader
        ?.animate({ opacity: [1, 0] }, { duration: FADE_MS, easing: 'ease', fill: 'forwards' })
        .addEventListener('finish', () => loader.remove())
}

export function failLoader() {
    const loader = document.getElementById('loader')
    const message = loader?.querySelector('.loader-error')
    if (!loader || !message) return
    loader.dataset.onlyTitle = ''
    message.textContent = 'The game could not start. Reload the page to try again.'
}
