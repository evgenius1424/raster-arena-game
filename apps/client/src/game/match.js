import { getWasmModuleSync } from '../wasm/client'

export const MODES = ['practice', 'ffa', 'duel', 'team', 'lance', 'arena']

const BOT_NAMES = ['Vex', 'Rook', 'Nyx', 'Kade', 'Juno', 'Orin', 'Sable', 'Wren', 'Pike', 'Lux']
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
})

const roster = new Map()
const killListeners = new Set()
const changeListeners = new Set()
const resetListeners = new Set()
const state = {
    paused: false,
    actions: {},
    botIndex: 0,
    engine: null,
    remote: false,
    localId: null,
    snapshot: EMPTY_STATE,
    receivedAt: 0,
    clockMs: 0,
    limits: { timeLimitS: 0, fragLimit: 0 },
}

export const Match = {
    init(mode = 'practice', { timeLimitS = 0, fragLimit = 0 } = {}) {
        const { WasmMatch } = getWasmModuleSync()
        state.limits = { timeLimitS, fragLimit }
        state.engine = new WasmMatch(normalizeMode(mode), timeLimitS, fragLimit, state.clockMs)
        refresh()
    },
    register(player, { name, local = false } = {}) {
        if (roster.has(player.id)) return roster.get(player.id)
        const entry = {
            id: player.id,
            name: name ?? BOT_NAMES[state.botIndex++ % BOT_NAMES.length],
            local,
            player,
        }
        roster.set(player.id, entry)
        if (local) state.localId = player.id
        state.engine?.add_player(player.id, entry.name)
        refresh()
        return entry
    },
    unregister(player) {
        if (!roster.delete(player.id)) return
        state.engine?.remove_player(player.id)
        refresh()
    },
    recordKill(victim, attackerId) {
        if (state.remote) return
        const attacker = roster.get(attackerId)
        const suicide = !attacker || attackerId === victim.id
        emitKill(
            victim.id,
            suicide ? null : attackerId,
            suicide ? null : attacker.player.currentWeapon,
        )
        state.engine?.record_kill(victim.id, suicide ? -1 : attackerId)
        refresh()
    },
    remoteKill(victimId, attackerId) {
        const suicide = !attackerId || attackerId === victimId
        emitKill(victimId, suicide ? null : attackerId, null)
    },
    advance(ms) {
        if (state.remote || !state.engine) return
        state.clockMs += ms
        state.engine.step(state.clockMs)
        if (state.engine.take_reset()) for (const fn of resetListeners) fn()
        refresh()
    },
    applyRemote(json, localId) {
        let parsed
        try {
            parsed = JSON.parse(json)
        } catch {
            return
        }
        state.remote = true
        state.localId = localId ?? state.localId
        const changed = parsed.v !== state.snapshot.v || parsed.phase !== state.snapshot.phase
        state.snapshot = parsed
        state.receivedAt = now()
        if (changed) emitChange()
    },
    leaveRemote() {
        state.remote = false
        refresh(true)
    },
    setMode(mode) {
        const { timeLimitS, fragLimit } = state.limits
        state.engine?.set_recipe(normalizeMode(mode), timeLimitS, fragLimit, state.clockMs)
        if (state.engine?.take_reset()) for (const fn of resetListeners) fn()
        refresh(true)
    },
    setReady(ready) {
        if (state.localId === null) return
        state.engine?.set_ready(state.localId, ready)
        refresh()
    },
    standings() {
        const teams = state.snapshot.teams
        return state.snapshot.players
            .map((p) => ({
                id: p.id,
                name: state.remote ? p.name : (roster.get(p.id)?.name ?? p.name),
                local: p.id === state.localId,
                team: p.team,
                frags: p.frags,
                deaths: p.deaths,
                ready: p.ready,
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
        }
    },
    get frozen() {
        const phase = state.snapshot.phase
        return phase === 'countdown' || phase === 'ended'
    },
    get localId() {
        return state.localId
    },
    nameOf(id) {
        const remote = state.snapshot.players.find((p) => p.id === id)?.name
        if (state.remote) return remote ?? '?'
        return roster.get(id)?.name ?? remote ?? '?'
    },
    reset() {
        state.engine?.restart(state.clockMs)
        state.engine?.take_reset()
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
    onReset(fn) {
        resetListeners.add(fn)
        return () => resetListeners.delete(fn)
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

function refresh(force = false) {
    if (state.remote || !state.engine) return
    const version = state.engine.version()
    if (!force && version === state.snapshot.v) return
    state.snapshot = JSON.parse(state.engine.state_json())
    state.receivedAt = state.clockMs
    emitChange()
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
