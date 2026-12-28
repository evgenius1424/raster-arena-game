import {
    memo,
    useCallback,
    useDeferredValue,
    useEffect,
    useLayoutEffect,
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
import { matchRows, modeOf } from './catalog'
import {
    currentRow,
    pageSections,
    roomStatus,
    searchableRows,
    typedRow,
    type RowContext,
} from './rows'
import { menu, refresh, useOpenMenu } from './store'
import { BLANK_THUMB } from './thumbs'
import type { MenuActions, Page, RoomInfo, Row, Section } from './types'

type Props = { actions: MenuActions; close(): void; play(): void }
type Player = { id: number; name: string; local: boolean; team: number; ready: boolean }

const PREVIEW_DELAY_MS = 80
const FIRST_ROWS = 12
const NO_SECTIONS: Section[] = []
const NO_ARENAS: [] = []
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
    ['H', 'Score bar: show or hide'],
    ['T', 'Next theme'],
    ['F', 'Fullscreen'],
    ['Esc', 'Menu'],
]

// Stays built while closed, so that Esc only has to show it.
export const Palette = memo(function Palette({ actions, close, play }: Props) {
    const { open, version } = useOpenMenu()
    const [page, setPage] = useState<Page>('root')
    const [query, setQuery] = useState('')
    const [picked, setPicked] = useState<string | null>(null)
    const input = useRef<HTMLInputElement>(null)
    const list = useRef<HTMLDivElement>(null)
    const pointed = useRef(false)
    const renamedFrom = useRef<Page>('settings')
    const room = actions.room()

    const pick = useCallback((id: string | null) => {
        pointed.current = false
        setPicked(id)
    }, [])
    const go = useCallback(
        (next: Page, focus: string | null = null) => {
            setPage(next)
            setQuery(next === 'name' ? actions.playerName() : '')
            pick(focus)
        },
        [actions, pick],
    )
    const point = (e: PointerEvent) => {
        // Rows that scroll under a resting pointer must not take the selection from the keyboard.
        if (!e.movementX && !e.movementY) return
        const id = (e.target as Element).closest<HTMLElement>('.pal-item')?.dataset.row
        if (!id || id === row?.id) return
        pointed.current = true
        setPicked(id)
    }
    const ctx = useMemo<RowContext>(
        () => ({
            version,
            actions,
            close,
            play,
            go: (next) => {
                if (next === 'name') renamedFrom.current = page
                go(next)
            },
        }),
        [version, page, actions, close, play, go],
    )
    const searching = page === 'root' && query.trim() !== ''
    const sections = useMemo(() => {
        if (page === 'controls' || page === 'name') return NO_SECTIONS
        return searching ? [{ id: 'results', rows: searchableRows(ctx) }] : pageSections(page, ctx)
    }, [ctx, page, searching])
    const typed = useMemo(() => (searching ? typedRow(query, ctx) : null), [ctx, searching, query])
    const shown = useMemo(() => {
        if (typed) return [{ id: 'results', rows: [typed] }]
        if (!query) return sections
        return sections
            .map((section) => ({ ...section, rows: matchRows(query, section.rows) }))
            .filter(({ rows }) => rows.length > 0)
    }, [sections, typed, query])
    // The rows below the fold follow a moment later, so a key press never waits for them.
    const view = `${page}:${query}`
    const complete = useDeferredValue(view) === view
    const rows = shown.flatMap((section) => section.rows)
    const wanted = picked ?? (query ? null : currentRow(page, actions))
    const row = rows.find((r) => r.id === wanted) ?? rows[0]
    const rowId = row?.id

    const back = () => {
        if (page === 'theme') actions.setTheme(savedThemeId())
        if (page !== 'root') go(page === 'name' ? renamedFrom.current : 'root', page)
        else if (query) search('')
        else close()
    }
    const search = (text: string) => {
        setQuery(text)
        pick(null)
    }
    const saveName = () => {
        actions.renamePlayer(query)
        go(renamedFrom.current, 'name')
        refresh()
    }
    const move = (index: number) => pick(rows.at(index % rows.length)?.id ?? null)
    const onKeyDown = (e: KeyboardEvent) => {
        if (e.nativeEvent.isComposing) return
        const direction = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
        const index = row ? rows.indexOf(row) : 0
        if (e.key === 'Escape' || (e.key === 'Backspace' && !query && page !== 'root')) {
            e.preventDefault()
            if (!e.repeat) back()
        } else if (e.key === 'Enter') {
            e.preventDefault()
            if (e.repeat) return
            if (page === 'name') saveName()
            else row?.run()
        } else if (e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey)) {
            e.preventDefault()
            move(e.metaKey ? -1 : index + 1)
        } else if (e.key === 'ArrowUp' || e.key === 'Tab') {
            e.preventDefault()
            move(e.metaKey ? 0 : index - 1)
        } else if (e.key === 'Home' || e.key === 'End') {
            if (page === 'name') return
            e.preventDefault()
            move(e.key === 'Home' ? 0 : -1)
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

    useLayoutEffect(() => {
        if (!open) return
        const field = input.current
        field?.focus({ preventScroll: true })
        return () => field?.blur()
    }, [open])
    useEffect(() => {
        if (!open) return
        void probeServer().then(refresh)
        return () => {
            actions.setTheme(savedThemeId())
            go('root')
        }
    }, [open, actions, go])
    useLayoutEffect(() => {
        if (list.current) list.current.scrollTop = 0
    }, [query, page])
    useLayoutEffect(() => {
        if (open && !pointed.current && rowId) reveal(list.current, rowId)
    }, [open, query, page, rowId, complete])
    useEffect(() => {
        if (!open || page !== 'theme' || !rowId) return
        const id = rowId.slice('theme:'.length)
        const timer = window.setTimeout(() => actions.setTheme(id), PREVIEW_DELAY_MS)
        return () => window.clearTimeout(timer)
    }, [open, page, rowId, actions])
    useEffect(() => {
        actions.expect((open && row?.leadsTo) || NO_ARENAS)
    }, [open, row, actions])

    return (
        <div
            className="pal-scrim"
            inert={!open}
            onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
                if (e.target === e.currentTarget) close()
                else input.current?.focus()
            }}
        >
            <div
                className={`pal pal-page-${page}`}
                role="dialog"
                aria-label="Menu"
                onKeyDown={onKeyDown}
            >
                <div className="pal-head">
                    {page !== 'root' && (
                        <button className="pal-crumb" tabIndex={-1} onClick={back}>
                            {TITLES[page]}
                        </button>
                    )}
                    <input
                        ref={input}
                        value={query}
                        onChange={(e) => search(e.target.value)}
                        maxLength={page === 'name' ? MAX_NAME_LENGTH : 200}
                        spellCheck={false}
                        autoComplete="off"
                        autoCorrect="off"
                        readOnly={page === 'controls'}
                        placeholder={PLACEHOLDERS[page] ?? ''}
                        role="combobox"
                        aria-label={TITLES[page] || 'Search the menu'}
                        aria-expanded={rows.length > 0}
                        aria-controls="pal-list"
                        aria-autocomplete="list"
                        aria-activedescendant={row && `pal-${row.id}`}
                        onBlur={() =>
                            requestAnimationFrame(() => menu.open && input.current?.focus())
                        }
                    />
                </div>
                {page === 'root' && room && !searching && <RoomPanel room={room} />}
                {page === 'controls' && <Controls />}
                {page === 'name' && (
                    <p className="pal-note">Others see this name above you and in the scores.</p>
                )}
                <div
                    ref={list}
                    id="pal-list"
                    className="pal-list"
                    role="listbox"
                    aria-label={TITLES[page] || 'Menu'}
                    hidden={page === 'controls' || page === 'name'}
                    onPointerMove={point}
                >
                    {!rows.length && (
                        <p className="pal-empty">
                            Nothing called “{query}”. Try a map, a mode or “4 bots”.
                        </p>
                    )}
                    {(complete ? shown : firstRows(shown)).map(({ id, heading, rows }) => (
                        <div
                            key={id}
                            className="pal-group"
                            role="group"
                            aria-labelledby={heading && `pal-heading-${id}`}
                        >
                            {heading && (
                                <div id={`pal-heading-${id}`} className="pal-heading">
                                    {heading}
                                </div>
                            )}
                            {rows.map((r) => (
                                <Item key={r.id} row={r} selected={r === row} />
                            ))}
                        </div>
                    ))}
                </div>
                <Footer page={page} row={row} demo={actions.isDemo()} back={back} />
            </div>
        </div>
    )
})

const Item = memo(function Item({ row, selected }: { row: Row; selected: boolean }) {
    return (
        <div
            id={`pal-${row.id}`}
            className={row.thumb ? 'pal-item pal-tall' : 'pal-item'}
            role="option"
            aria-selected={selected}
            data-row={row.id}
            onClick={row.run}
        >
            {row.thumb ? <Thumb src={row.thumb} /> : <span className="pal-icon">{row.icon}</span>}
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
        </div>
    )
})

// Shows the last picture until the next one is painted.
function Thumb({ src }: { src: string }) {
    const shown = useRef(src)
    if (src !== BLANK_THUMB) shown.current = src
    return (
        <img className="pal-thumb" src={shown.current} alt="" decoding="sync" draggable={false} />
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
            <span>{row.value}</span>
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

function firstRows(sections: Section[]): Section[] {
    let left = FIRST_ROWS
    return sections
        .map((section) => {
            const rows = section.rows.slice(0, Math.max(0, left))
            left -= rows.length
            return { ...section, rows }
        })
        .filter(({ rows }) => rows.length > 0)
}

function reveal(list: HTMLElement | null, id: string) {
    const item = list?.querySelector(`[data-row="${id}"]`)
    if (!item) return
    const above = item.previousElementSibling
    if (above?.className === 'pal-heading') above.scrollIntoView({ block: 'nearest' })
    item.scrollIntoView({ block: 'nearest' })
}
