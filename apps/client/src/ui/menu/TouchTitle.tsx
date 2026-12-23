import { useRef } from 'react'
import { activeTheme } from '../../themes/active'
import { copyText } from '../clipboard'
import { mapName } from './catalog'
import { stepMap, stepTheme } from './rows'
import { toast, useMenu } from './store'
import { BLANK_THUMB, mapThumb, themeThumb } from './thumbs'
import type { MenuActions } from './types'

export function TouchTitle({ actions }: { actions: MenuActions }) {
    useMenu()
    const map = actions.currentMap()
    return (
        <div className="title touch">
            <h1>
                <span>Raster</span> <span>Arena</span>
            </h1>
            <div className="touch-panel">
                <div className="touch-cards">
                    <Card
                        label="Theme"
                        value={activeTheme.name}
                        thumb={themeThumb(activeTheme.id)}
                        onClick={() => stepTheme(actions, 1)}
                    />
                    <Card
                        label="Map"
                        value={mapName(map)}
                        thumb={mapThumb(map, activeTheme.id)}
                        onClick={() => stepMap(actions, 1)}
                    />
                </div>
                <button className="touch-send" onClick={sendLink}>
                    Send to my computer
                </button>
            </div>
            <p>You need a keyboard to play. Tap a card for a new look.</p>
        </div>
    )
}

type CardProps = { label: string; value: string; thumb: string; onClick(): void }

function Card({ label, value, thumb, onClick }: CardProps) {
    const shown = useRef(thumb)
    if (thumb !== BLANK_THUMB) shown.current = thumb
    return (
        <button className="touch-card" onClick={onClick}>
            <img src={shown.current} alt="" draggable={false} />
            <span className="title-pick">
                <small>{label}</small>
                <span key={value} className="pal-pop">
                    {value}
                </span>
            </span>
        </button>
    )
}

async function sendLink() {
    const url = `${location.origin}/`
    if (navigator.share) {
        await navigator.share({ title: 'Raster Arena', url }).catch(() => {})
        return
    }
    toast((await copyText(url)) ? 'Link copied' : url)
}
