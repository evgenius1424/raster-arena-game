import { Match, type Phase } from '../game/match'
import type { Replay } from '../game/replay'
import { activeTheme } from '../themes/active'
import { copyText } from '../ui/clipboard'
import { isTouch } from '../ui/device'
import { menu, toast } from '../ui/menu/store'
import { createReplayCard, type ReplayAction } from '../ui/replayCard'
import { forgetFragLink, fragLink } from './fragLink'
import type { ReplayScreen } from './replayScreen'

const ONLINE_WAIT_MS = 1500
const OFFLINE_WAIT_MS = 2300

interface RecapOptions {
    screen: ReplayScreen
    isOnline(): boolean
    highlights(): Replay[]
    mapName(): string
    play(): void
}

export type Recap = ReturnType<typeof createRecap>

export function createRecap({ screen, isOnline, highlights, mapName, play }: RecapOptions) {
    const card = createReplayCard()
    const state = {
        source: null as 'match' | 'link' | null,
        replays: [] as Replay[],
        index: 0,
        links: new Map<Replay, string | null>(),
        phase: Match.state.phase as Phase,
        timer: 0,
    }
    Match.onChange(followMatch)
    window.addEventListener('keydown', onKey, true)

    return {
        watchLink(replay: Replay) {
            open('link', [replay])
        },
        close,
    }

    function followMatch() {
        const { phase } = Match.state
        const me = Match.standings().find((standing) => standing.local)
        if (phase === 'ended' && state.phase !== 'ended') {
            window.clearTimeout(state.timer)
            state.timer = window.setTimeout(begin, isOnline() ? ONLINE_WAIT_MS : OFFLINE_WAIT_MS)
        } else if (state.source === 'match' && (phase !== 'ended' || (me?.ready && !isOnline()))) {
            close()
        }
        state.phase = phase
    }

    function begin() {
        if (Match.state.phase !== 'ended' || menu.open || document.hidden) return
        const replays = highlights()
        if (replays.length) open('match', replays)
    }

    function open(source: 'match' | 'link', replays: Replay[]) {
        close()
        state.source = source
        state.replays = replays
        watch(0)
    }

    function close() {
        if (!state.source) return
        if (state.source === 'link') forgetFragLink()
        state.source = null
        screen.stop()
        card.hide()
        for (const replay of state.replays) replay.free()
        state.replays = []
        state.links.clear()
    }

    function watch(index: number) {
        const { replays } = state
        state.index = (index + replays.length) % replays.length
        const replay = replays[state.index]
        const weapon = activeTheme.weaponName(replay.weapon)
        const text = {
            note: state.source === 'link' ? '' : noteFor(state.index, replays.length),
            title: `${replay.attackerName} got ${replay.victimName}`,
            detail: replay.feat ? `${replay.feat} · ${weapon}` : weapon,
        }
        card.show(text, actions(true))
        screen.play(replay, state.source === 'link' ? () => watch(0) : rest)
    }

    function rest() {
        screen.stop()
        card.rest(actions(false))
    }

    function actions(playing: boolean): ReplayAction[] {
        const share = {
            label: isTouch ? 'Send' : 'Copy link',
            key: 'C',
            run: () => void sendLink(),
        }
        if (state.source === 'link') {
            return isTouch
                ? [
                      { ...share, key: undefined, main: true },
                      { label: 'About the game', run: close },
                  ]
                : [{ label: 'Play', key: '↵', main: true, run: play }, share]
        }
        const next = {
            label: state.replays.length > 1 ? 'Next frag' : 'Watch again',
            key: '→',
            run: () => watch(state.index + 1),
        }
        return [next, share, ...(playing ? [{ label: 'Scores', key: '↓', run: rest }] : [])]
    }

    function onKey(event: KeyboardEvent) {
        if (!state.source || menu.open || event.repeat) return
        if (event.metaKey || event.ctrlKey || event.altKey) return
        const run = actionFor(event)
        if (!run) return
        event.preventDefault()
        event.stopImmediatePropagation()
        run()
    }

    function actionFor({ code }: KeyboardEvent) {
        if (code === 'KeyC') return () => void sendLink()
        if (state.source === 'link') return code === 'Escape' ? close : null
        if (code === 'ArrowRight') return () => watch(state.index + 1)
        if (code === 'ArrowLeft') return () => watch(state.index - 1)
        const leaves = code === 'ArrowDown' || code === 'Escape' || code === 'Space'
        return leaves && screen.active ? rest : null
    }

    async function sendLink() {
        const replay = state.replays[state.index]
        if (!state.links.has(replay)) state.links.set(replay, fragLink(replay, mapName()))
        const url = state.links.get(replay)
        if (!url) return toast('This frag does not fit in a link')
        if (isTouch && navigator.share) {
            return navigator.share({ title: 'Raster Arena', url }).catch(() => {})
        }
        toast((await copyText(url)) ? 'Link copied' : 'The browser did not allow copying')
    }
}

function noteFor(index: number, count: number) {
    if (index === 0) return 'Best frag'
    return `${index + 1} of ${count}`
}
