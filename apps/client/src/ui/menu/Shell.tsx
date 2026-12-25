import { useCallback } from 'react'
import { isTouch } from '../device'
import { Palette } from './Palette'
import { useMenu } from './store'
import { Title } from './Title'
import { TouchTitle } from './TouchTitle'
import type { MenuActions } from './types'

type Props = { actions: MenuActions; open(): void; close(): void; play(): void }

export function Shell({ actions, open, close, play }: Props) {
    const menu = useMenu()
    const start = useCallback(() => play(), [play])
    return (
        <>
            {actions.isDemo() && isTouch && !menu.open && <TouchTitle actions={actions} />}
            {actions.isDemo() && !isTouch && (
                <Title actions={actions} hidden={menu.open} play={start} open={open} />
            )}
            {(!isTouch || menu.open) && <Palette actions={actions} close={close} play={start} />}
            {menu.toast && (
                <div className="menu-toast" key={menu.toast} role="status">
                    {menu.toast}
                </div>
            )}
        </>
    )
}
