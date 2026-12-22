import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Game } from './Game'
import { initWasm } from './wasm/client'
import './styles.css'

initWasm().catch(console.error)

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <Game />
    </StrictMode>,
)
