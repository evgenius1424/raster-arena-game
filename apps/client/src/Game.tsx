import { useEffect, useRef } from 'react'
import { failLoader } from './loader'

export function Game() {
    const booted = useRef(false)

    useEffect(() => {
        if (booted.current) return
        booted.current = true
        loadApp().catch((error) => {
            console.error(error)
            failLoader()
        })
    }, [])

    return <div id="game" />
}

function loadApp(): Promise<unknown> {
    const bench = new URLSearchParams(location.search).has('bench')
    return bench ? import('./bench/main') : import('./app/main')
}
