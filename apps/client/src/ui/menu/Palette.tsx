import { Command } from 'cmdk'
import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
    type PointerEvent,
    type ReactNode,
} from 'react'
import { MAX_NAME_LENGTH } from '../../core/playerName'
import { Match } from '../../game/match'
import { probeServer } from '../../net/transport'
import { savedThemeId } from '../../themes/active'
import { TEAM_COLORS } from '../matchHud'
import { modeOf, scoreMatch } from './catalog'
import { currentRow, pageSections, roomStatus, searchRows, type RowContext } from './rows'
import { useMenu } from './store'
import { warmThemeThumbs } from './thumbs'
import type { MenuActions, Page, RoomInfo, Row } from './types'

type Props = { actions: MenuActions; close(): void; play(): void }
type Player = { id: number; name: string; local: boolean; team: number; ready: boolean }

const PREVIEW_DELAY_MS = 160
const TITLES: Record<Page, string> = {
    root: '',
    look: 'Character',
    theme: 'Theme',
    map: 'Map',
    mode: 'Mode',
    level: 'Bot level',
    settings: 'Settings',
    controls: 'Controls',
    name: 'Player name',
}
const PLACEHOLDERS: Partial<Record<Page, string>> = {
    root: 'Try “duel spire 3 bots”',
    look: 'Search characters',
    theme: 'Search themes',
    map: 'Search maps',
    mode: 'Search modes',
    level: 'Search levels',
    settings: 'Search settings',
    name: 'Type a name',
}
const CONTROLS: [string, string][] = [
    ['W A S D', 'Move, jump, crouch'],
    ['Mouse  ↑ ↓', 'Aim'],
    ['← →', 'Face left or right'],
    ['Click  Space', 'Fire'],
    ['Q E', 'Previous, next weapon'],
    ['/  Right ⇧', 'The same, by the arrows'],
    ['1 – 9', 'Pick a weapon'],
    ['R', 'Ready or rematch'],
    ['Tab', 'Scores'],
    ['N', 'Names: tap to switch, hold to peek'],
    ['T', 'Next theme'],
    ['F', 'Fullscreen'],
    ['Esc', 'Menu'],
]

export function Palette({ actions, close, play }: Props) {
    useMenu()
    const [page, setPage] = useState<Page>('root')
    const [query, setQuery] = useState('')
    const [selected, setSelected] = useState(() => currentRow('root', actions))
    const input = useRef<HTMLInputElement>(null)
    const target = useRef(selected)
    const list = useRef<HTMLDivElement>(null)
    const renamedFrom = useRef<Page>('settings')
    const room = actions.room()

    const go = (next: Page, focus = currentRow(next, actions)) => {
        if (next === 'name') renamedFrom.current = page
        setPage(next)
        setQuery(next === 'name' ? actions.playerName() : '')
        target.current = focus
        setSelected(focus)
        input.current?.focus()
    }
    const ctx: RowContext = { actions, go, close, play }
    const searching = page === 'root' && query.trim() !== ''
    const sections = searching
        ? [{ id: 'results', heading: undefined, rows: searchRows(query, ctx) }]
        : page === 'controls' || page === 'name'
          ? []
          : pageSections(page, ctx)
    const rows = sections.flatMap((section) => section.rows)
    const row = rows.find((r) => r.id === selected)

    const back = () => {
        if (page === 'theme') actions.setTheme(savedThemeId())
        if (page !== 'root') go(page === 'name' ? renamedFrom.current : 'root', page)
        else if (query) setQuery('')
        else close()
    }
    const saveName = () => {
        actions.renamePlayer(query)
        go(renamedFrom.current, 'name')
    }
    const onKeyDown = (e: KeyboardEvent) => {
        if (e.nativeEvent.isComposing) return
        const direction = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
        if (e.key === 'Escape' || (e.key === 'Backspace' && !query && page !== 'root')) {
            e.preventDefault()
            if (!e.repeat) back()
        } else if (e.key === 'Enter' && e.repeat) {
            e.preventDefault()
        } else if (page === 'name' && e.key === 'Enter') {
            e.preventDefault()
            saveName()
        } else if (e.key === 'Tab') {
            e.preventDefault()
            const next = e.shiftKey ? 'ArrowUp' : 'ArrowDown'
            input.current?.dispatchEvent(new window.KeyboardEvent('keydown', arrow(next)))
        } else if (direction && row?.step) {
            e.preventDefault()
            row.step(direction)
        } else if (direction && !query && page === 'root' && direction > 0 && row?.opens) {
            e.preventDefault()
            row.run()
        } else if (direction < 0 && !query && page !== 'root') {
            e.preventDefault()
            back()
        }
    }

    useEffect(() => {
        void probeServer()
        warmThemeThumbs()
        input.current?.focus({ preventScroll: true })
        return () => actions.setTheme(savedThemeId())
    }, [actions])
    useEffect(() => {
        list.current?.scrollTo({ top: 0 })
    }, [query, page])
    useEffect(() => {
        const frame = requestAnimationFrame(() => setSelected(target.current))
        return () => cancelAnimationFrame(frame)
    }, [page])
    useEffect(() => {
        if (page !== 'theme' || !selected.startsWith('theme:')) return
        const id = selected.slice('theme:'.length)
        const timer = window.setTimeout(() => actions.setTheme(id), PREVIEW_DELAY_MS)
        return () => window.clearTimeout(timer)
    }, [page, selected, actions])

    return (
        <div
            className="pal-scrim"
            onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                if (e.target === e.currentTarget) close()
                else input.current?.focus()
            }}
        >
            <Command
                className={`pal pal-page-${page}`}
                label="Menu"
                loop
                vimBindings={false}
                shouldFilter={page !== 'name'}
                filter={(id, search, keywords) =>
                    id === 'quick-start' || id === 'join'
                        ? 1
                        : scoreMatch(search, keywords?.[0] ?? id, keywords?.slice(1))
                }
                value={selected}
                onValueChange={setSelected}
                onKeyDown={onKeyDown}
                onPointerMoveCapture={ignoreStillPointer}
            >
                <div className="pal-head">
                    {page !== 'root' && (
                        <button className="pal-crumb" tabIndex={-1} onClick={back}>
                            {TITLES[page]}
                        </button>
                    )}
                    <Command.Input
                        ref={input}
                        value={query}
                        onValueChange={setQuery}
                        maxLength={page === 'name' ? MAX_NAME_LENGTH : 200}
                        spellCheck={false}
                        readOnly={page === 'controls'}
                        placeholder={PLACEHOLDERS[page] ?? ''}
                        onBlur={() => requestAnimationFrame(() => input.current?.focus())}
                    />
                </div>
                {page === 'root' && room && !searching && <RoomPanel room={room} />}
                {page === 'controls' && <Controls />}
                {page === 'name' && (
                    <p className="pal-note">Others see this name above you and in the scores.</p>
                )}
                <Command.List ref={list} hidden={page === 'controls' || page === 'name'}>
                    <Command.Empty>
                        Nothing called “{query}”. Try a map, a mode or “4 bots”.
                    </Command.Empty>
                    {sections.map((section) => (
                        <Command.Group key={section.id} heading={section.heading}>
                            {section.rows.map((r) => (
                                <Item key={r.id} row={r} />
                            ))}
                        </Command.Group>
                    ))}
                </Command.List>
                <Footer page={page} row={row} demo={actions.isDemo()} back={back} />
            </Command>
        </div>
    )
}

function Item({ row }: { row: Row }) {
    const keywords = useMemo(() => [row.label, ...(row.keywords ?? [])], [row.label, row.keywords])
    return (
        <Command.Item
            value={row.id}
            keywords={keywords}
            onSelect={row.run}
            className={row.thumb ? 'pal-tall' : undefined}
        >
            {row.thumb ? (
                <img className="pal-thumb" src={row.thumb} alt="" draggable={false} />
            ) : (
                <span className="pal-icon">{row.icon}</span>
            )}
            <span className="pal-text">
                <span className="pal-label">{row.label}</span>
                {row.hint && <span className="pal-hint">{row.hint}</span>}
            </span>
            {row.meter !== undefined && (
                <span className="pal-meter">
                    <i style={{ transform: `scaleX(${row.meter})` }} />
                </span>
            )}
            {row.current && <span className="pal-current">Current</span>}
            {row.value !== undefined && <Value row={row} />}
            {row.opens && !row.step && <span className="pal-chevron">›</span>}
        </Command.Item>
    )
}

function Value({ row }: { row: Row }) {
    if (!row.step) return <span className="pal-value">{row.value}</span>
    const nudge = (direction: number) => (e: { stopPropagation(): void }) => {
        e.stopPropagation()
        row.step?.(direction)
    }
    return (
        <span className="pal-value pal-steps">
            <button tabIndex={-1} aria-label={`Previous ${row.label}`} onClick={nudge(-1)}>
                ‹
            </button>
            <span key={row.value} className="pal-pop">
                {row.value}
            </span>
            <button tabIndex={-1} aria-label={`Next ${row.label}`} onClick={nudge(1)}>
                ›
            </button>
        </span>
    )
}

function RoomPanel({ room }: { room: RoomInfo }) {
    const live = room.status === 'hosting' || room.status === 'joined'
    const players = live ? (Match.standings() as Player[]) : []
    return (
        <div className={`pal-room pal-${room.status}`}>
            <div className="pal-status">
                <i />
                {roomStatus(room)}
                {live && <span>{modeOf(Match.state.mode).name}</span>}
            </div>
            {room.notice && <p>{room.notice}</p>}
            {!room.online && <p>Test mode: the link only works in this browser.</p>}
            {players.length > 0 && (
                <ul>
                    {players.map((p) => (
                        <li key={p.id} style={{ color: TEAM_COLORS[p.team] || undefined }}>
                            {p.name}
                            {p.local && <em>you</em>}
                            {p.ready && <b>ready</b>}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

function Controls() {
    return (
        <dl className="pal-controls">
            {CONTROLS.map(([keys, what]) => (
                <div key={what}>
                    <dt>
                        {keys.split(/(?<!Right) +/).map((key) => (
                            <Key key={key}>{key}</Key>
                        ))}
                    </dt>
                    <dd>{what}</dd>
                </div>
            ))}
        </dl>
    )
}

type FooterProps = { page: Page; row?: Row; demo: boolean; back(): void }

function Footer({ page, row, demo, back }: FooterProps) {
    const enter =
        page === 'name'
            ? 'save'
            : (row?.action ?? (row?.opens ? 'open' : row?.step ? 'change' : 'select'))
    return (
        <div className="pal-foot">
            {page !== 'controls' && page !== 'name' && (
                <span>
                    <Key>↑</Key>
                    <Key>↓</Key>move
                </span>
            )}
            {row?.step && (
                <span>
                    <Key>←</Key>
                    <Key>→</Key>change
                </span>
            )}
            {page !== 'controls' && (
                <span>
                    <Key>↵</Key>
                    {enter}
                </span>
            )}
            <button className="pal-foot-end" tabIndex={-1} onClick={back}>
                <Key>esc</Key>
                {page !== 'root' ? 'back' : demo ? 'close' : 'resume'}
            </button>
        </div>
    )
}

function Key({ children }: { children: ReactNode }) {
    return <kbd>{children}</kbd>
}

// Rows that scroll under a resting pointer must not take the selection from the keyboard.
function ignoreStillPointer(e: PointerEvent) {
    if (!e.movementX && !e.movementY) e.stopPropagation()
}

function arrow(key: string) {
    return { key, bubbles: true, cancelable: true }
}
