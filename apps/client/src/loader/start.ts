declare const LOADER_NAMES: Record<'themes' | 'maps', Record<string, string>>

{
    const { themes, maps } = LOADER_NAMES
    const params = new URLSearchParams(location.search)
    const loader = document.getElementById('loader')!
    const theme = params.get('theme') ?? localStorage.getItem('ra-theme')
    if (theme && Object.hasOwn(themes, theme)) loader.dataset.theme = theme
    if (params.has('host') || params.has('join')) loader.dataset.onlyTitle = ''
    const map = params.get('mapfile') ?? 'crucible'
    const names: Record<string, string> = {
        theme: themes[loader.dataset.theme!],
        map: maps[map] ?? map,
        menuKey: /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K',
    }
    for (const el of loader.querySelectorAll<HTMLElement>('[data-name]'))
        el.textContent = names[el.dataset.name!]
    loader.dataset.ready = ''
    if (params.has('bench')) loader.remove()
}
