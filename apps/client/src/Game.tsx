import { useEffect, useRef } from 'react'

const DEFAULT_BOTS = 2

export function Game() {
    const booted = useRef(false)

    useEffect(() => {
        if (booted.current) return
        booted.current = true
        window.__GAME_BOTS = readBotCount()
        import('./app/bootstrap.js').catch(console.error)
    }, [])

    return (
        <>
            <div id="game" />
            <div id="console">
                <div id="console-content">
                    RASTER-ARENA-WEB
                    <br />
                    Press <strong>~</strong> to toggle console. Type <strong>help</strong> for
                    commands.
                </div>
                <input id="console-input" placeholder="Enter command..." />
            </div>
        </>
    )
}

function readBotCount() {
    const raw = new URLSearchParams(location.search).get('bots')
    const value = raw === null ? DEFAULT_BOTS : Number(raw)
    return Number.isFinite(value) && value >= 0 ? Math.min(Math.floor(value), 7) : DEFAULT_BOTS
}
