{
    const params = new URLSearchParams(location.search)
    const loader = document.getElementById('loader')
    const theme = params.get('theme') ?? localStorage.getItem('ra-theme')
    if (theme) loader.dataset.theme = theme
    if (params.has('bench')) loader.remove()
}
