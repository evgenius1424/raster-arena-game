import { useState } from 'react'
import { downloadApp } from './desktopApp'
import { lastPlace, openInApp, playInBrowser, type Place } from './inviteChoice'
import './menu/title.css'
import './inviteDoor.css'

export function InviteDoor({ onPlay }: { onPlay(): void }) {
    const [preferred] = useState(lastPlace)
    const [sentToApp, setSentToApp] = useState(false)

    return (
        <main className="menu-root invite-door">
            <div className="title">
                <h1>Raster Arena</h1>
                <h2>You’re invited to a match</h2>
                <div className="title-dock">
                    <Choice
                        place="app"
                        preferred={preferred}
                        onClick={() => {
                            openInApp()
                            setSentToApp(true)
                        }}
                    >
                        Open in the app
                    </Choice>
                    <Choice
                        place="browser"
                        preferred={preferred}
                        onClick={() => {
                            playInBrowser()
                            onPlay()
                        }}
                    >
                        Play in browser
                    </Choice>
                </div>
                <p role="status">
                    {sentToApp ? 'Did the app not open? ' : 'No app yet? '}
                    <button onClick={downloadApp}>Download it for Mac</button>
                    {sentToApp ? ' or play in the browser.' : ' or play right here.'}
                </p>
            </div>
        </main>
    )
}

type ChoiceProps = { place: Place; preferred: Place; onClick(): void; children: string }

function Choice({ place, preferred, onClick, children }: ChoiceProps) {
    const isPreferred = place === preferred
    return (
        <button
            className={isPreferred ? 'title-play' : undefined}
            autoFocus={isPreferred}
            onClick={onClick}
        >
            {children} {isPreferred && <kbd>↵</kbd>}
        </button>
    )
}
