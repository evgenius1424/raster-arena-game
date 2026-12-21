import { useCallback } from 'react'
import { Palette } from './Palette'
import { useMenu } from './store'
import { Title } from './Title'
import type { MenuActions } from './types'

type Props = { actions: MenuActions; open(): void; close(): void; play(): void }

export function Shell({ actions, open, close, play }: Props) {
    const menu = useMenu()
    const start = useCallback(() => play(), [play])
    return (
        <>
            {actions.isDemo() && (
                <Title actions={actions} hidden={menu.open} play={start} open={open} />
            )}
            {menu.open && <Palette actions={actions} close={close} play={start} />}
            {menu.toast && (
                <div className="menu-toast" key={menu.toast} role="status">
                    {menu.toast}
                </div>
            )}
        </>
    )
}
