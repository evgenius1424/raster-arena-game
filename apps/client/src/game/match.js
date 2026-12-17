const BOT_NAMES = ['Vex', 'Rook', 'Nyx', 'Kade', 'Juno', 'Orin', 'Sable', 'Wren', 'Pike', 'Lux']

const stats = new Map()
const killListeners = new Set()
const changeListeners = new Set()
const state = { paused: false, actions: {}, botIndex: 0 }

export const Match = {
    register(player, { name, local = false } = {}) {
        if (stats.has(player.id)) return stats.get(player.id)
        const entry = {
            id: player.id,
            name: name ?? BOT_NAMES[state.botIndex++ % BOT_NAMES.length],
            local,
            frags: 0,
            deaths: 0,
            player,
        }
        stats.set(player.id, entry)
        emitChange()
        return entry
    },
    unregister(player) {
        if (stats.delete(player.id)) emitChange()
    },
    recordKill(victim, attackerId) {
        const victimEntry = stats.get(victim.id)
        const attackerEntry = stats.get(attackerId)
        const suicide = !attackerEntry || attackerId === victim.id
        if (victimEntry) victimEntry.deaths++
        if (attackerEntry) attackerEntry.frags += suicide ? -1 : 1
        const event = {
            victim: victimEntry?.name ?? '?',
            attacker: suicide ? null : attackerEntry.name,
            weapon: suicide ? null : (attackerEntry.player.currentWeapon ?? null),
            localInvolved: !!(victimEntry?.local || (!suicide && attackerEntry.local)),
            attackerLocal: !suicide && !!attackerEntry?.local,
            victimLocal: !!victimEntry?.local,
        }
        for (const fn of killListeners) fn(event)
        emitChange()
    },
    standings() {
        return [...stats.values()].sort((a, b) => b.frags - a.frags || a.deaths - b.deaths)
    },
    reset() {
        for (const entry of stats.values()) {
            entry.frags = 0
            entry.deaths = 0
        }
        emitChange()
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

function emitChange() {
    for (const fn of changeListeners) fn()
}
