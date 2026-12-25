import { useEffect } from 'react'
import { activeTheme } from '../../themes/active'
import { mapName } from './catalog'
import { inviteFriends, stepMap, stepTheme } from './rows'
import { isKey } from '../keys'
import { useMenu } from './store'
import type { MenuActions } from './types'

type Props = { actions: MenuActions; hidden: boolean; play(): void; open(): void }

const PLAY_CODES = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'Space',
    'Enter',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
])
const MENU_KEY = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'

export function Title({ actions, hidden, play, open }: Props) {
    useMenu()
    useEffect(() => {
        if (hidden) return
        const onKey = (e: KeyboardEvent) => {
            if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
            if (PLAY_CODES.has(e.code)) play()
            else if (isKey(e, 'i')) inviteFriends(actions)
            else if (isKey(e, 'm')) stepMap(actions, 1)
        }
        window.addEventListener('keydown', onKey, true)
        return () => window.removeEventListener('keydown', onKey, true)
    }, [actions, hidden, play])

    return (
        <div className={`title${hidden ? ' title-hidden' : ''}`} inert={hidden}>
            <h1>Raster Arena</h1>
            <div className="title-dock" onMouseDown={(e) => e.stopPropagation()}>
                <button className="title-play" onClick={play}>
                    Play <kbd>↵</kbd>
                </button>
                <button onClick={() => inviteFriends(actions)}>
                    Invite friends <kbd>I</kbd>
                </button>
                <i />
                <button onClick={() => stepTheme(actions, 1)}>
                    <Swatch label="Theme" value={activeTheme.name} /> <kbd>T</kbd>
                </button>
                <button onClick={() => stepMap(actions, 1)}>
                    <Swatch label="Map" value={mapName(actions.currentMap())} /> <kbd>M</kbd>
                </button>
                <i />
                <button onClick={open}>
                    Menu <kbd>{MENU_KEY}</kbd>
                </button>
            </div>
            <p>
                Or just move. <kbd>W</kbd>
                <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd> and you take over.
            </p>
        </div>
    )
}

function Swatch({ label, value }: { label: string; value: string }) {
    return (
        <span className="title-pick">
            <small>{label}</small>
            <span key={value} className="pal-pop">
                {value}
            </span>
        </span>
    )
}
