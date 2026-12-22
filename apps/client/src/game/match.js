import { assignOutfits } from '../core/outfits'
import { encodeReady, encodeRecipe } from '../net/protocol'

const MODES = ['practice', 'ffa', 'duel', 'team', 'rail', 'arena']

export const BOT_NAMES = [
    'Vex',
    'Rook',
    'Nyx',
    'Kade',
    'Juno',
    'Orin',
    'Sable',
    'Wren',
    'Pike',
    'Lux',
]
const EMPTY_STATE = Object.freeze({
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
})

const roster = new Map()
const killListeners = new Set()
const changeListeners = new Set()
const state = {
    paused: false,
    actions: {},
    botIndex: 0,
    sim: null,
    remote: false,
    localId: null,
    offlineId: null,
    snapshot: EMPTY_STATE,
    outfits: new Map(),
    receivedAt: 0,
    clockMs: 0,
    limits: { timeLimitS: 0, fragLimit: 0 },
}

export const Match = {
    init(sim, mode = 'practice', { timeLimitS = 0, fragLimit = 0 } = {}) {
        state.sim = sim
        state.limits = { timeLimitS, fragLimit }
        sim.setRecipe(normalizeMode(mode), timeLimitS, fragLimit)
        refresh()
    },
    register(player, { name, local = false } = {}) {
        if (roster.has(player.id)) return roster.get(player.id)
        const entry = { id: player.id, local, player }
        roster.set(player.id, entry)
        if (local) state.localId = state.offlineId = player.id
        state.sim.join(player, name ?? BOT_NAMES[state.botIndex++ % BOT_NAMES.length])
        refresh()
        return entry
    },
    setOutfit(outfit) {
        state.sim.setOutfit(state.offlineId, outfit)
        refresh()
    },
    rename(name) {
        state.sim.rename(state.offlineId, name)
        refresh()
    },
    unregister(player) {
        if (!roster.delete(player.id)) return
        state.sim.leave(player)
        refresh()
    },
    announceKill(victimId, attackerId, weapon) {
        const suicide = !attackerId || attackerId === victimId
        emitKill(victimId, suicide ? null : attackerId, suicide ? null : weapon)
    },
    advance(ms) {
        if (state.remote) return
        state.clockMs += ms
        refresh()
        readyBots()
    },
    applyRemote(json, localId) {
        let parsed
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
    setSender(fn) {
        state.send = fn
    },
    setMode(mode) {
        const { timeLimitS, fragLimit } = state.limits
        if (state.remote) {
            state.send?.(encodeRecipe(normalizeMode(mode), timeLimitS, fragLimit))
            return
        }
        state.sim.setRecipe(normalizeMode(mode), timeLimitS, fragLimit)
        refresh(true)
    },
    setReady(ready) {
        if (state.localId === null) return
        if (state.remote) {
            state.send?.(encodeReady(ready))
            return
        }
        state.sim.setReady(state.localId, ready)
        refresh()
    },
    standings() {
        const teams = state.snapshot.teams
        return state.snapshot.players
            .map((p) => ({
                id: p.id,
                name: p.name,
                local: p.id === state.localId,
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
    },
    get state() {
        const s = state.snapshot
        const elapsed = state.remote ? now() - state.receivedAt : state.clockMs - state.receivedAt
        return {
            mode: s.mode,
            phase: s.phase,
            leftMs: s.left === null ? null : Math.max(0, s.left - elapsed),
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
    },
    teamOf(id) {
        return state.snapshot.players.find((p) => p.id === id)?.team ?? 0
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
    nameOf(id) {
        return state.snapshot.players.find((p) => p.id === id)?.name ?? '?'
    },
    outfitOf(id) {
        return state.outfits.get(id)
    },
    dress(players) {
        for (const p of players) Object.assign(p, state.outfits.get(p.id))
    },
    reset() {
        state.sim.restart()
        refresh(true)
    },
    onKill(fn) {
        killListeners.add(fn)
        return () => killListeners.delete(fn)
    },
    onChange(fn) {
        changeListeners.add(fn)
        return () => changeListeners.delete(fn)
    },
    get paused() {
        return state.paused
    },
    setPaused(value) {
        state.paused = value
    },
    setActions(actions) {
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
        if (!p.ready && roster.has(p.id) && !roster.get(p.id).local) state.sim.setReady(p.id, true)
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

function setSnapshot(snapshot) {
    state.snapshot = snapshot
    state.outfits = assignOutfits(snapshot.players)
}

function emitKill(victimId, attackerId, weapon) {
    const event = {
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

function normalizeMode(mode) {
    return MODES.includes(mode) ? mode : 'practice'
}

function now() {
    return performance.now()
}
