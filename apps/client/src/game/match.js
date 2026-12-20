import { getWasmModuleSync } from '../wasm/client'

const MSG_MATCH_CMD = 0x05
const CMD_READY = 0x01
const CMD_RECIPE = 0x02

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

const hitsThisTick = new Map()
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
        if (!this.canRespawn(player.id)) {
            player.dead = true
            player.health = 0
        }
        return entry
    },
    unregister(player) {
        if (!roster.delete(player.id)) return
        state.engine?.remove_player(player.id)
        refresh()
    },
    recordShot(id) {
        if (state.remote) return
        state.engine?.record_shot(id)
    },
    recordHit(id) {
        if (state.remote || hitsThisTick.get(id) === state.clockMs) return
        hitsThisTick.set(id, state.clockMs)
        state.engine?.record_hit(id)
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
        readyBots()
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
    setSender(fn) {
        state.send = fn
    },
    setMode(mode) {
        const { timeLimitS, fragLimit } = state.limits
        if (state.remote) {
            state.send?.(encodeRecipe(normalizeMode(mode), timeLimitS, fragLimit))
            return
        }
        state.engine?.set_recipe(normalizeMode(mode), timeLimitS, fragLimit, state.clockMs)
        const reset = state.engine?.take_reset()
        refresh(true)
        if (reset) for (const fn of resetListeners) fn()
    },
    setReady(ready) {
        if (state.localId === null) return
        if (state.remote) {
            state.send?.(new Uint8Array([MSG_MATCH_CMD, CMD_READY, ready ? 1 : 0]))
            return
        }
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
    get draining() {
        return !!state.snapshot.drain
    },
    get rules() {
        return state.snapshot.rules ?? EMPTY_STATE.rules
    },
    teamOf(id) {
        return state.snapshot.players.find((p) => p.id === id)?.team ?? 0
    },
    canRespawn(id) {
        const s = state.snapshot
        const scoring = s.phase === 'live' || s.phase === 'overtime'
        return !(s.rules?.rounds && scoring && s.eliminated?.includes(id))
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

function readyBots() {
    const phase = state.snapshot.phase
    if (phase !== 'warmup' && phase !== 'ended') return
    for (const p of state.snapshot.players) {
        if (!p.ready && roster.has(p.id) && !roster.get(p.id).local)
            state.engine.set_ready(p.id, true)
    }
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

function encodeRecipe(mode, timeLimitS, fragLimit) {
    const name = new TextEncoder().encode(mode)
    const out = new Uint8Array(3 + name.length + 8)
    const view = new DataView(out.buffer)
    out.set([MSG_MATCH_CMD, CMD_RECIPE, name.length])
    out.set(name, 3)
    view.setUint32(3 + name.length, timeLimitS, true)
    view.setUint32(7 + name.length, fragLimit, true)
    return out
}

function normalizeMode(mode) {
    return MODES.includes(mode) ? mode : 'practice'
}

function now() {
    return performance.now()
}
