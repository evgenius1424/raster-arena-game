import { useEffect, useRef } from 'react'

export function Game() {
    const booted = useRef(false)

    useEffect(() => {
        if (booted.current) return
        booted.current = true
        import('./app/bootstrap.js').catch(console.error)
    }, [])

    return <div id="game" />
}
