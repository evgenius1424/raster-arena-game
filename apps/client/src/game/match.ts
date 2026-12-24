import { assignOutfits, type WornOutfit, type Contestant } from '../core/outfits'
import { encodeReady, encodeRecipe } from '../net/protocol'
import type { Player } from './player'
import type { MenuActions } from '../ui/menu/types'
import type { Sim } from './sim'
import type { Outfit } from '../core/playerOutfit'

export type Phase = 'warmup' | 'countdown' | 'live' | 'overtime' | 'ended'

export interface Limits {
    timeLimitS: number
    fragLimit: number
}

export type Winner = { player?: number; team?: number; draw?: boolean }

export interface Rules {
    loadout: 'default' | 'rail' | 'full'
    instakill: boolean
    pickups: boolean
    friendlyFire: boolean
    rounds: boolean
}

export interface MatchPlayer extends Contestant {
    name: string
    frags: number
    deaths: number
    rounds: number
    ready: boolean
    shots: number
    hits: number
}

export interface MatchSnapshot {
    v: number
    mode: string
    phase: Phase
    left: number | null
    time: number
    frags: number
    teams: boolean
    winner: Winner | null
    score: [number, number]
    players: MatchPlayer[]
    round: number
    rules: Rules
    eliminated: number[]
    drain: boolean
}

export type MatchState = ReturnType<typeof viewOf>

export type Standing = ReturnType<typeof rank>[number]

export interface KillEvent extends KillDetails {
    victimId: number
    attackerId: number | null
    victim: string
    attacker: string | null
    weapon: number | null
    localInvolved: boolean
    attackerLocal: boolean
    victimLocal: boolean
}

interface KillDetails {
    attackerHealth: number
}

interface RosterEntry {
    id: number
    local: boolean
    player: Player
}

const MODES = ['practice', 'ffa', 'duel', 'team', 'rail', 'arena']
const EMPTY_STATE = Object.freeze<MatchSnapshot>({
    v: 0,
    mode: 'practice',
    phase: 'live',
    left: null,
    time: 0,
    frags: 0,
    teams: false,
    winner: null,
    score: [0, 0],
    players: [],
    round: 0,
    rules: {
        loadout: 'default',
        instakill: false,
        pickups: true,
        friendlyFire: false,
        rounds: false,
    },
    eliminated: [],
    drain: false,
})

const roster = new Map<number, RosterEntry>()
const killListeners = new Set<(event: KillEvent) => void>()
const changeListeners = new Set<() => void>()
const members = new Map<number, MatchPlayer>()
const state = {
    paused: false,
    actions: {} as MenuActions,
    sim: null! as Sim,
    send: null as ((bytes: Uint8Array<ArrayBuffer>) => void) | null,
    remote: false,
    localId: null as number | null,
    offlineId: null! as number,
    snapshot: EMPTY_STATE,
    view: viewOf(EMPTY_STATE),
    standings: null as Standing[] | null,
    rankedFor: null as number | null,
    outfits: new Map<number, WornOutfit>(),
    receivedAt: 0,
    clockMs: 0,
    limits: { timeLimitS: 0, fragLimit: 0 },
}

export const Match = {
    init(sim: Sim, mode = 'practice', { timeLimitS = 0, fragLimit = 0 } = {}) {
        state.sim = sim
        state.limits = { timeLimitS, fragLimit }
        sim.setRecipe(normalizeMode(mode), timeLimitS, fragLimit)
        refresh()
    },
    register(player: Player, { name, local = false }: { name: string; local?: boolean }) {
        if (roster.has(player.id)) return roster.get(player.id)!
        const entry = { id: player.id, local, player }
        roster.set(player.id, entry)
        if (local) state.localId = state.offlineId = player.id
        state.sim.join(player, name)
        refresh()
        return entry
    },
    setOutfit(outfit: Outfit) {
        state.sim.setOutfit(state.offlineId, outfit)
        refresh()
    },
    rename(name: string, id = state.offlineId) {
        state.sim.rename(id, name)
        refresh()
    },
    unregister(player: Player) {
        if (!roster.delete(player.id)) return
        state.sim.leave(player)
        refresh()
    },
    announceKill(
        victimId: number,
        attackerId: number,
        weapon: number | null,
        details: KillDetails,
    ) {
        const suicide = !attackerId || attackerId === victimId
        emitKill(victimId, suicide ? null : attackerId, suicide ? null : weapon, details)
    },
    advance(ms: number) {
        if (state.remote) return
        state.clockMs += ms
        refresh()
        readyBots()
    },
    applyRemote(json: string, localId: number) {
        let parsed: MatchSnapshot
        try {
            parsed = JSON.parse(json)
        } catch {
            return
        }
        const changed =
            !state.remote || parsed.v !== state.snapshot.v || parsed.phase !== state.snapshot.phase
        state.remote = true
        state.localId = localId ?? state.localId
        setSnapshot(parsed)
        state.receivedAt = now()
        if (changed) emitChange()
    },
    leaveRemote() {
        state.remote = false
        state.localId = state.offlineId
        refresh(true)
    },
    setSender(fn: (bytes: Uint8Array<ArrayBuffer>) => void) {
        state.send = fn
    },
    setMode(mode: string, { timeLimitS, fragLimit } = state.limits) {
        if (state.remote) {
            state.send?.(encodeRecipe(normalizeMode(mode), timeLimitS, fragLimit))
            return
        }
        state.sim.setRecipe(normalizeMode(mode), timeLimitS, fragLimit)
        refresh(true)
    },
    setReady(ready: boolean) {
        if (state.localId === null) return
        if (state.remote) {
            state.send?.(encodeReady(ready))
            return
        }
        state.sim.setReady(state.localId, ready)
        refresh()
    },
    standings() {
        if (!state.standings || state.rankedFor !== state.localId) {
            state.rankedFor = state.localId
            state.standings = rank(state.snapshot, state.localId)
        }
        return state.standings
    },
    // The same object until the match changes. Only the time left moves on.
    get state() {
        const { snapshot, view, receivedAt } = state
        if (snapshot.left !== null) {
            const elapsed = (state.remote ? now() : state.clockMs) - receivedAt
            view.leftMs = Math.max(0, snapshot.left - elapsed)
        }
        return view
    },
    teamOf(id: number) {
        return members.get(id)?.team ?? 0
    },
    get frozen() {
        const phase = state.snapshot.phase
        return phase === 'countdown' || phase === 'ended'
    },
    get localId() {
        return state.localId
    },
    get canChangeRecipe() {
        return !state.remote || state.snapshot.players[0]?.id === state.localId
    },
    nameOf(id: number) {
        return members.get(id)?.name ?? '?'
    },
    outfitOf(id: number) {
        return state.outfits.get(id)
    },
    dress(players: Player[]) {
        for (let i = 0; i < players.length; i++) {
            const player = players[i]
            const outfit = state.outfits.get(player.id)
            if (!outfit) continue
            if (player.skin !== outfit.skin) player.skin = outfit.skin
            if (player.look !== outfit.look) player.look = outfit.look
        }
    },
    reset() {
        state.sim.restart()
        refresh(true)
    },
    onKill(fn: (event: KillEvent) => void) {
        killListeners.add(fn)
        return () => killListeners.delete(fn)
    },
    onChange(fn: () => void) {
        changeListeners.add(fn)
        return () => changeListeners.delete(fn)
    },
    get paused() {
        return state.paused
    },
    setPaused(value: boolean) {
        state.paused = value
    },
    setActions(actions: MenuActions) {
        state.actions = actions
    },
    get actions() {
        return state.actions
    },
}

function readyBots() {
    const phase = state.snapshot.phase
    if (phase !== 'warmup' && phase !== 'ended') return
    for (const p of state.snapshot.players) {
        if (!p.ready && roster.has(p.id) && !roster.get(p.id)!.local) state.sim.setReady(p.id, true)
    }
}

function refresh(force = false) {
    if (state.remote || !state.sim) return
    const version = state.sim.matchVersion()
    if (!force && version === state.snapshot.v) return
    setSnapshot(state.sim.matchState())
    state.receivedAt = state.clockMs
    emitChange()
}

function setSnapshot(snapshot: MatchSnapshot) {
    state.snapshot = snapshot
    state.view = viewOf(snapshot)
    state.standings = null
    members.clear()
    for (const p of snapshot.players) members.set(p.id, p)
    state.outfits = assignOutfits(snapshot.players)
}

function viewOf(s: MatchSnapshot) {
    return {
        mode: s.mode,
        phase: s.phase,
        leftMs: s.left,
        timeLimitMs: s.time,
        fragLimit: s.frags,
        teams: s.teams,
        winner: s.winner,
        teamScores: s.score,
        round: s.round ?? 0,
        eliminated: s.eliminated ?? [],
        rules: s.rules ?? EMPTY_STATE.rules,
        drain: !!s.drain,
    }
}

function rank({ players, teams }: MatchSnapshot, localId: number | null) {
    return players
        .map((p) => ({
            id: p.id,
            name: p.name,
            local: p.id === localId,
            team: p.team,
            frags: p.frags,
            deaths: p.deaths,
            rounds: p.rounds ?? 0,
            ready: p.ready,
            shots: p.shots ?? 0,
            hits: p.hits ?? 0,
        }))
        .sort(
            (a, b) => (teams ? a.team - b.team : 0) || b.frags - a.frags || a.deaths - b.deaths,
        )
}

function emitKill(
    victimId: number,
    attackerId: number | null,
    weapon: number | null,
    details: KillDetails,
) {
    const event: KillEvent = {
        ...details,
        victimId,
        attackerId,
        victim: Match.nameOf(victimId),
        attacker: attackerId === null ? null : Match.nameOf(attackerId),
        weapon,
        localInvolved: victimId === state.localId || attackerId === state.localId,
        attackerLocal: attackerId !== null && attackerId === state.localId,
        victimLocal: victimId === state.localId,
    }
    for (const fn of killListeners) fn(event)
}

function emitChange() {
    for (const fn of changeListeners) fn()
}

function normalizeMode(mode: string) {
    return MODES.includes(mode) ? mode : 'practice'
}

function now() {
    return performance.now()
}
