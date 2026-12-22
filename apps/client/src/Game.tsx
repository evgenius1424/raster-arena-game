import { useEffect, useRef } from 'react'

export function Game() {
    const booted = useRef(false)

    useEffect(() => {
        if (booted.current) return
        booted.current = true
        loadApp().catch(console.error)
    }, [])

    return <div id="game" />
}

function loadApp(): Promise<unknown> {
    const bench = new URLSearchParams(location.search).has('bench')
    return bench ? import('./bench/main') : import('./app/main')
}
