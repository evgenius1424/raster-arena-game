import { Sound } from '../audio/sound'
import { Settings } from '../core/settings'
import { noteMatch } from '../core/personalBest'
import { Match, type KillEvent } from '../game/match'
import { createMoments } from '../game/moments'
import { markRival } from '../render/nameTags'
import { activeTheme as theme } from '../themes/active'
import { isKey, isTyping } from './keys'
import { modeOf } from './menu/catalog'
import { themedStyle } from './themedStyle'

const MIN_SHOTS = 10

type Standing = {
    id: number
    name: string
    local: boolean
    team: number
    frags: number
    deaths: number
    rounds: number
    ready: boolean
    shots: number
    hits: number
}
type Winner = { player?: number; team?: number; draw?: boolean } | null
type State = {
    mode: string
    phase: string
    leftMs: number | null
    fragLimit: number
    teams: boolean
    winner: Winner
    teamScores: [number, number]
    round: number
    eliminated: number[]
    rules: { rounds: boolean; instakill: boolean }
    drain: boolean
}

export const TEAM_NAMES = ['', 'Red', 'Blue']
export const TEAM_COLORS = ['', '#ff5a5f', '#4da3ff']

const WARN_MS = 60_000
const TICK_MS = 10_000
const BANNER_MS = 1600
const EVENT_MS = 2200
const SAME_EVENT_MS = 200
const READY_KEY = 'r'

type EventKind = 'plain' | 'moment' | 'death'
type HudEvent = { title: string; detail?: string; kind?: EventKind }

const moments = createMoments()
const ui = {
    top: null as HTMLElement | null,
    banner: null as HTMLElement | null,
    event: null as HTMLElement | null,
    end: null as HTMLElement | null,
}
const track = {
    state: null as State | null,
    shownSecond: -1,
    scoreBar: true,
    theme: '',
    drain: false,
    phase: '',
    second: -1,
    warned: false,
    leading: false,
    bannerTimer: 0,
    eventTimer: 0,
    event: { title: '' } as HudEvent,
    eventAt: -Infinity,
    praise: '',
    topHtml: '',
    endHtml: '',
}

export function mountMatchHud(root: HTMLElement) {
    themedStyle(hudStyle)
    ui.top = el('div', 'mh-top mh-hidden')
    ui.banner = el('div', 'mh-banner mh-hidden')
    ui.event = el('div', 'mh-event mh-hidden')
    ui.end = el('div', 'mh-end mh-hidden')
    root.prepend(ui.top, ui.banner, ui.event, ui.end)

    Match.onKill(announceKill)
    Match.onChange(() => {
        if (standings().every((s) => s.frags === 0 && s.deaths === 0)) moments.clear()
        trackLead()
        render()
    })
    document.addEventListener('keydown', (e) => {
        if (!isKey(e, READY_KEY) || e.repeat || isTyping(e)) return
        const phase = matchState().phase
        if (phase !== 'warmup' && phase !== 'ended') return
        const me = standings().find((s) => s.local)
        if (!me) return
        Match.setReady(!me.ready)
        if (!me.ready) Sound.play('readyUp')
    })
    requestAnimationFrame(followClock)
}

function followClock() {
    requestAnimationFrame(followClock)
    const state = matchState()
    const second = state.leftMs === null ? -1 : Math.ceil(state.leftMs / 1000)
    if (
        state !== track.state ||
        second !== track.shownSecond ||
        theme.id !== track.theme ||
        Settings.showScoreBar !== track.scoreBar
    )
        render()
}

function render() {
    const state = matchState()
    track.state = state
    track.shownSecond = state.leftMs === null ? -1 : Math.ceil(state.leftMs / 1000)
    track.theme = theme.id
    track.scoreBar = Settings.showScoreBar
    if (state.phase !== track.phase) enterPhase(state, track.phase)
    if (state.drain && !track.drain) {
        showBanner('Overtime', 'Health drains until one is left', 'mh-warn')
        Sound.play('clockWarn')
    }
    track.drain = state.drain
    tickClock(state)
    renderTop(state)
    renderEnd(state)
}

function enterPhase(state: State, previous: string) {
    track.phase = state.phase
    track.second = -1
    track.warned = false
    if (state.phase === 'live' && previous === 'countdown') {
        showBanner('Fight', '', 'mh-go')
        Sound.play('fight')
    } else if (state.phase === 'overtime') {
        showBanner('Sudden death', 'Next frag wins', 'mh-warn')
        Sound.play('clockWarn')
    } else if (state.phase === 'ended') {
        hideBanner()
        track.praise = praiseMatch(state)
        Sound.matchEnd()
    } else if (state.phase === 'warmup' && previous && previous !== 'warmup') {
        showBanner('Warmup', `Press ${READY_KEY.toUpperCase()} when ready`, '')
    }
}

function tickClock(state: State) {
    if (state.leftMs === null) return
    const second = Math.ceil(state.leftMs / 1000)
    if (second === track.second) return
    track.second = second
    if (state.phase === 'countdown' && second > 0) {
        const sub =
            state.rules.rounds && state.round > 0
                ? `Round ${state.round + 1}`
                : modeOf(state.mode).name
        showBanner(String(second), sub, 'mh-count')
        Sound.play('countdownTick')
        return
    }
    if (state.phase !== 'live') return
    if (!track.warned && state.leftMs <= WARN_MS && state.leftMs > WARN_MS - 2000) {
        track.warned = true
        showBanner('1 minute left', '', 'mh-warn')
        Sound.play('clockWarn')
    } else if (state.leftMs <= TICK_MS && second > 0) {
        Sound.play('countdownTick')
    }
}

function renderTop(state: State) {
    const html = topHtml(state)
    if (html === track.topHtml || !ui.top) return
    track.topHtml = html
    ui.top.innerHTML = html
    ui.top.classList.toggle('mh-hidden', html === '')
}

function topHtml(state: State) {
    if (state.mode === 'practice' || state.phase === 'countdown' || state.phase === 'ended')
        return ''
    const list = standings()
    if (state.phase === 'warmup') {
        const ready = list.filter((s) => s.ready).length
        const me = list.find((s) => s.local)
        const when =
            state.leftMs === null ? 'Waiting for players' : `Starts in ${clock(state.leftMs)}`
        const hint = me?.ready
            ? `Ready · ${ready}/${list.length}`
            : `Press ${READY_KEY.toUpperCase()} when ready · ${ready}/${list.length}`
        return `<div class="mh-title">Warmup</div><div class="mh-line">${when}</div><div class="mh-sub">${hint}</div>`
    }
    if (!Settings.showScoreBar) return ''
    const clockHtml =
        state.phase === 'overtime' || state.drain
            ? `<div class="mh-clock mh-ot">${state.drain ? 'Overtime' : 'Sudden death'}</div>`
            : `<div class="mh-clock ${clockTone(state.leftMs)}">${state.leftMs === null ? '' : clock(state.leftMs)}</div>`
    if (state.teams) {
        const [red, blue] = state.teamScores
        const limit = state.fragLimit
        return `<div class="mh-race">${teamSide(1, red, limit)}${clockHtml}${teamSide(2, blue, limit)}</div>`
    }
    if (list.length === 2 && state.mode === 'duel') {
        const me = list.find((s) => s.local) ?? list[0]!
        const other = list.find((s) => s !== me)!
        return `<div class="mh-race">${duelSide(me, true)}${clockHtml}${duelSide(other, false)}</div>`
    }
    const out = list.some((s) => s.local && state.eliminated.includes(s.id))
    const alive = list.length - state.eliminated.length
    const round = state.rules.rounds
        ? `<div class="mh-sub">Round ${state.round} · ${alive} alive${out ? ' · you are out, watching until the next round' : ''}</div>`
        : ''
    return `${clockHtml}<div class="mh-line">${ffaLine(list, state.fragLimit, state.rules.rounds)}</div>${round}`
}

function ffaLine(list: Standing[], limit: number, rounds: boolean) {
    const me = list.find((s) => s.local)
    if (!me) return ''
    const score = (s: Standing) => (rounds ? s.rounds : s.frags)
    const others = list.filter((s) => s !== me)
    const best = Math.max(...others.map(score), -Infinity)
    const rank = 1 + others.filter((s) => score(s) > score(me)).length
    const gap =
        others.length === 0
            ? ''
            : score(me) > best
              ? ` · <span class="mh-up">+${score(me) - best}</span>`
              : score(me) === best
                ? ' · tied'
                : ` · leader ${best}`
    const cap = limit > 0 ? ` · to ${limit}` : ''
    const unit = rounds ? ` win${score(me) === 1 ? '' : 's'}` : ''
    return `<span class="mh-rank">${ordinal(rank)}</span> ${score(me)}${unit}${gap}${cap}`
}

function teamSide(team: number, score: number, limit: number) {
    const fill = limit > 0 ? Math.max(0, Math.min(1, score / limit)) : 0
    return `<div class="mh-side mh-team${team}"><div class="mh-score">${score}</div><div class="mh-bar"><i style="width:${fill * 100}%"></i></div><div class="mh-sub">${TEAM_NAMES[team]}</div></div>`
}

function duelSide(s: Standing, mine: boolean) {
    return `<div class="mh-side ${mine ? 'mh-me' : ''}"><div class="mh-score">${s.frags}</div><div class="mh-sub">${escape(s.name)}</div></div>`
}

function renderEnd(state: State) {
    const html = state.phase === 'ended' ? endHtml(state) : ''
    if (html === track.endHtml || !ui.end) return
    track.endHtml = html
    ui.end.innerHTML = html
    ui.end.classList.toggle('mh-hidden', html === '')
}

function endHtml(state: State) {
    const list = standings()
    const me = list.find((s) => s.local)
    const voted = list.filter((s) => s.ready).length
    const rows = list
        .map((s, i) => {
            const color = state.teams ? ` style="color:${TEAM_COLORS[s.team]}"` : ''
            const rounds = state.rules.rounds ? `<td>${s.rounds}</td>` : ''
            return `<tr class="${s.local ? 'mh-me' : ''}"><td>${i + 1}</td><td${color}>${escape(s.name)}</td>${rounds}<td>${s.frags}</td><td>${s.deaths}</td><td>${s.shots ? `${Math.round((s.hits / s.shots) * 100)}%` : '–'}</td></tr>`
        })
        .join('')
    const awards = pickAwards(list)
        .map(
            (a) =>
                `<div class="mh-award"><b>${a.title}</b><span>${escape(a.name)}</span><em>${a.detail}</em></div>`,
        )
        .join('')
    const next = state.leftMs === null ? '' : ` · next match in ${clock(state.leftMs)}`
    const vote = me?.ready
        ? `Rematch voted · ${voted}/${list.length}${next}`
        : `Press ${READY_KEY.toUpperCase()} for rematch · ${voted}/${list.length}${next}`
    return `<div class="mh-panel">
<div class="mh-mode">${modeOf(state.mode).name}</div>
<div class="mh-winner" style="color:${winnerColor(state)}">${winnerText(state, list)}</div>
${track.praise ? `<div class="mh-praise">${track.praise}</div>` : ''}
<div class="mh-awards">${awards}</div>
<table><tr><th>#</th><th>Player</th>${state.rules.rounds ? '<th>Rounds</th>' : ''}<th>Frags</th><th>Deaths</th><th>Accuracy</th></tr>${rows}</table>
<div class="mh-sub">${vote}</div>
</div>`
}

function winnerText(state: State, list: Standing[]) {
    const w = state.winner
    if (!w || w.draw) return 'Draw'
    if (w.team) return `${TEAM_NAMES[w.team]} team wins`
    const player = list.find((s) => s.id === w.player)
    if (!player) return 'Match over'
    return player.local ? 'You win' : `${escape(player.name)} wins`
}

function winnerColor(state: State) {
    const w = state.winner
    if (w?.team) return TEAM_COLORS[w.team]
    return hex(theme.ui.accent)
}

function pickAwards(list: Standing[]) {
    if (list.length < 2) return []
    const awards = []
    const top = [...list].sort((a, b) => b.frags - a.frags)[0]!
    awards.push({ title: 'Top fragger', name: top.name, detail: `${top.frags} frags` })
    const calm = [...list].sort((a, b) => a.deaths - b.deaths || b.frags - a.frags)[0]!
    if (calm.id !== top.id) {
        awards.push({ title: 'Untouchable', name: calm.name, detail: `${calm.deaths} deaths` })
    }
    const accuracy = (s: Standing) => (s.shots >= MIN_SHOTS ? s.hits / s.shots : -1)
    const sharp = [...list].sort((a, b) => accuracy(b) - accuracy(a))[0]!
    if (accuracy(sharp) > 0) {
        awards.push({
            title: 'Sharpshooter',
            name: sharp.name,
            detail: `${Math.round(accuracy(sharp) * 100)}% accuracy`,
        })
    }
    return awards
}

function trackLead() {
    const state = matchState()
    if (state.teams || state.mode === 'practice' || state.phase !== 'live') {
        track.leading = false
        return
    }
    const list = standings()
    const me = list.find((s) => s.local)
    if (!me) return
    const best = Math.max(0, ...list.filter((s) => !s.local).map((s) => s.frags))
    const lead = me.frags > 0 && me.frags > best
    if (lead && !track.leading) {
        Sound.lead(true)
        showLead('You took the lead')
    } else if (!lead && track.leading && best >= me.frags) {
        Sound.lead(false)
        showLead('You lost the lead')
    }
    track.leading = lead
}

function showBanner(title: string, sub: string, tone: string) {
    if (!ui.banner) return
    ui.banner.className = `mh-banner ${tone}`
    ui.banner.innerHTML = `<div class="mh-big">${title}</div>${sub ? `<div class="mh-sub">${sub}</div>` : ''}`
    clearTimeout(track.bannerTimer)
    track.bannerTimer = window.setTimeout(hideBanner, BANNER_MS)
}

function hideBanner() {
    ui.banner?.classList.add('mh-hidden')
}

function announceKill(event: KillEvent) {
    const moment = moments.note(event, Match.localId, performance.now())
    if (event.victimLocal) return showDeath(event)
    if (!moment) return
    if (moment.title) showEvent({ ...moment, kind: 'moment' })
    else showEvent({ title: `You fragged ${event.victim}` })
}

function showDeath({ attacker, attackerId, attackerHealth }: KillEvent) {
    if (attackerId === null) return showEvent({ title: 'That one was you', kind: 'death' })
    showEvent({
        title: `${attacker} got you`,
        detail: attackerHealth > 0 ? healthLeft(attackerHealth) : 'You got each other',
        kind: 'death',
    })
    markRival(attackerId, EVENT_MS)
}

function healthLeft(health: number) {
    return matchState().rules.instakill ? undefined : `${health} health left`
}

function showLead(title: string) {
    const { event, eventAt } = track
    const sameEvent = performance.now() - eventAt < SAME_EVENT_MS
    if (sameEvent && event.kind === 'death') return
    if (sameEvent && event.kind === 'moment') showEvent({ ...event, detail: title })
    else showEvent({ title })
}

function showEvent(event: HudEvent) {
    if (!ui.event) return
    const { title, detail, kind = 'plain' } = event
    track.event = event
    track.eventAt = performance.now()
    ui.event.className = `mh-event mh-event-${kind}`
    ui.event.innerHTML = `<div>${escape(title)}</div>${detail ? `<div class="mh-sub">${escape(detail)}</div>` : ''}`
    clearTimeout(track.eventTimer)
    track.eventTimer = window.setTimeout(() => ui.event?.classList.add('mh-hidden'), EVENT_MS)
}

function praiseMatch({ mode }: State) {
    const me = standings().find((s) => s.local)
    if (!me) return ''
    return noteMatch({ mode, shots: me.shots, hits: me.hits, bestRun: moments.bestRun() })
}

function matchState() {
    return Match.state as unknown as State
}

function standings() {
    return Match.standings() as Standing[]
}

function clockTone(leftMs: number | null) {
    if (leftMs === null) return ''
    if (leftMs <= TICK_MS) return 'mh-danger'
    if (leftMs <= WARN_MS) return 'mh-amber'
    return ''
}

function clock(ms: number) {
    const total = Math.ceil(ms / 1000)
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function ordinal(n: number) {
    const suffixes = ['th', 'st', 'nd', 'rd']
    const v = n % 100
    return `${n}${suffixes[(v - 20) % 10] ?? suffixes[v] ?? 'th'}`
}

function escape(text: string) {
    return text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)
}

function el(tag: string, className: string) {
    const node = document.createElement(tag)
    node.className = className
    return node
}

function hex(color: number) {
    return `#${color.toString(16).padStart(6, '0')}`
}

function rgba(color: number, alpha: number) {
    return `rgba(${(color >> 16) & 255},${(color >> 8) & 255},${color & 255},${alpha})`
}

function hudStyle() {
    const t = theme.ui
    return `
.mh-hidden { display: none !important; }
.mh-top { position: absolute; top: 14px; left: 50%; transform: translateX(-50%); min-width: 220px; padding: 8px 18px 10px; text-align: center; border-radius: 10px; background: ${rgba(t.panel, 0.72)}; border: 1px solid ${rgba(t.panelEdge, 0.18)}; }
.mh-title { font-size: 13px; font-weight: 700; letter-spacing: 4px; text-transform: uppercase; color: ${hex(t.accent)}; }
.mh-clock { font-size: 34px; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; letter-spacing: 1px; }
.mh-clock.mh-amber { color: ${hex(t.armor)}; }
.mh-clock.mh-danger { color: ${hex(t.danger)}; animation: mh-pulse 1s steps(2) infinite; }
.mh-clock.mh-ot { font-size: 20px; letter-spacing: 3px; text-transform: uppercase; color: ${hex(t.danger)}; padding: 6px 0; }
.mh-line { margin-top: 4px; font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; }
.mh-sub { margin-top: 2px; font-size: 13px; font-weight: 600; color: ${hex(t.dim)}; letter-spacing: 1px; }
.mh-rank { color: ${hex(t.accent)}; font-weight: 700; text-transform: uppercase; }
.mh-up { color: ${hex(t.health)}; }
.mh-race { display: flex; align-items: center; gap: 18px; }
.mh-race .mh-clock { min-width: 96px; }
.mh-side { min-width: 64px; }
.mh-side .mh-score { font-size: 30px; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
.mh-side.mh-me .mh-score { color: ${hex(t.accent)}; }
.mh-team1 .mh-score { color: ${TEAM_COLORS[1]}; }
.mh-team2 .mh-score { color: ${TEAM_COLORS[2]}; }
.mh-bar { height: 4px; margin-top: 5px; background: ${rgba(t.text, 0.12)}; border-radius: 2px; overflow: hidden; }
.mh-bar i { display: block; height: 100%; background: currentColor; transition: width .2s; }
.mh-team1 .mh-bar { color: ${TEAM_COLORS[1]}; }
.mh-team2 .mh-bar { color: ${TEAM_COLORS[2]}; }
.mh-banner { position: absolute; top: 30%; left: 50%; transform: translate(-50%, -50%); text-align: center; animation: mh-in .18s ease-out; text-shadow: 0 2px 0 ${rgba(t.panel, 0.9)}, 0 0 24px ${rgba(t.panel, 0.8)}; }
.mh-big { font-size: 64px; font-weight: 700; letter-spacing: 6px; text-transform: uppercase; line-height: 1; }
.mh-count .mh-big { font-size: 112px; color: ${hex(t.accent)}; }
.mh-go .mh-big { color: ${hex(t.health)}; }
.mh-warn .mh-big { color: ${hex(t.danger)}; font-size: 48px; }
.mh-banner .mh-sub { font-size: 18px; margin-top: 8px; }
.mh-event { position: absolute; top: calc(50% + 70px); left: 50%; transform: translateX(-50%); padding: 4px 14px; border-radius: 8px; background: ${rgba(t.panel, 0.6)}; font-size: 17px; font-weight: 700; letter-spacing: 1px; text-align: center; animation: mh-rise .15s ease-out; }
.mh-event .mh-sub { font-size: 14px; color: ${hex(t.text)}; }
.mh-event-moment { font-size: 22px; color: ${hex(t.accent)}; }
.mh-event-death { background: ${rgba(t.panel, 0.82)}; }
.mh-end { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: ${rgba(t.panel, 0.45)}; animation: mh-fade .3s ease-out; }
.mh-end .mh-panel { min-width: 420px; padding: 26px 32px; border-radius: 14px; background: ${rgba(t.panel, 0.92)}; border: 1px solid ${rgba(t.panelEdge, 0.25)}; text-align: center; }
.mh-mode { font-size: 13px; font-weight: 700; letter-spacing: 4px; text-transform: uppercase; color: ${hex(t.dim)}; }
.mh-winner { font-size: 52px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; margin: 4px 0 14px; }
.mh-praise { margin: -6px 0 16px; font-size: 17px; font-weight: 600; color: ${hex(t.health)}; }
.mh-awards { display: flex; gap: 10px; justify-content: center; margin-bottom: 16px; }
.mh-award { display: flex; flex-direction: column; padding: 8px 14px; border-radius: 8px; background: ${rgba(t.text, 0.05)}; min-width: 110px; }
.mh-award b { font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: ${hex(t.accent)}; }
.mh-award span { font-size: 17px; font-weight: 700; }
.mh-award em { font-size: 12px; font-style: normal; color: ${hex(t.dim)}; }
.mh-end table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 16px; font-variant-numeric: tabular-nums; }
.mh-end th { font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: ${hex(t.dim)}; text-align: left; padding: 4px 8px; }
.mh-end td { padding: 5px 8px; text-align: left; border-top: 1px solid ${rgba(t.text, 0.06)}; }
.mh-end tr.mh-me td { color: ${hex(t.accent)}; font-weight: 700; }
@keyframes mh-in { from { opacity: 0; transform: translate(-50%, -40%) scale(1.08); } }
@keyframes mh-fade { from { opacity: 0; } }
@keyframes mh-rise { from { opacity: 0; transform: translate(-50%, 6px); } }
@keyframes mh-pulse { 50% { opacity: .55; } }
@media (prefers-reduced-motion: reduce) { .mh-banner, .mh-event, .mh-end { animation: none; } .mh-clock.mh-danger { animation: none; } }
`
}
