const FADE_MS = 500

export function hideLoader() {
    const loader = document.getElementById('loader')
    loader
        ?.animate({ opacity: [1, 0] }, { duration: FADE_MS, easing: 'ease', fill: 'forwards' })
        .addEventListener('finish', () => loader.remove())
}

export function failLoader() {
    const message = document.querySelector('#loader p')
    if (message) message.textContent = 'The game could not start. Reload the page to try again.'
}
