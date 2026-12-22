{
    const params = new URLSearchParams(location.search)
    const loader = document.getElementById('loader')
    const pick = (id) =>
        [...document.querySelectorAll('[data-loader]')].find((t) => t.dataset.loader === id)
    const scene = pick(params.get('theme') ?? localStorage.getItem('ra-theme')) ?? pick('foundry')

    if (params.has('bench')) loader.remove()
    else {
        loader.querySelector('.loader-stage').append(scene.content)
        loader.style.background = loader.querySelector('[data-ground]').dataset.ground
        for (const path of loader.querySelectorAll('[data-scatter]')) {
            path.setAttribute('d', scatter(...path.dataset.scatter.split(' ').map(Number)))
        }
    }

    function scatter(count, seed, length) {
        let d = ''
        let n = seed * 7919
        const next = () => (n = (n * 16807) % 2147483647) / 2147483647
        while (count--) {
            const x = Math.round(next() * 1280)
            const y = Math.round(next() * 720)
            for (const top of [y, y + 720]) d += `M${x} ${top}l${length * -0.07 || 0.1} ${length}`
        }
        return d
    }
}
