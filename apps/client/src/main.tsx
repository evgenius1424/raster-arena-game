import { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Game } from './Game'
import { initWasm } from './wasm/client'
import { countVisit } from './visits'
import { InviteDoor } from './ui/InviteDoor'
import { asksWhereToPlay } from './ui/inviteChoice'
import './styles.css'

initWasm().catch(console.error)
countVisit()

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Entrance />
    </StrictMode>,
)

function Entrance() {
    const [asking, setAsking] = useState(asksWhereToPlay)
    return asking ? <InviteDoor onPlay={() => setAsking(false)} /> : <Game />
}
