import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Game } from './Game'
import { initWasm } from './wasm/client'
import { countVisit } from './visits'
import './styles.css'

initWasm().catch(console.error)
countVisit()

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Game />
    </StrictMode>,
)
