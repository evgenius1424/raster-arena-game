export const SkinId = {
    BLUE: 'b',
    RED: 'r',
    WHITE: 'white',
    DARK: 'dk',
    BROWN: 'bn',
    NUKER: 'nuker',
}

export const DEFAULT_SKIN = SkinId.BLUE
export const MULTIPLAYER_SKINS = Object.freeze([
    SkinId.BLUE,
    SkinId.RED,
    SkinId.WHITE,
    SkinId.DARK,
    SkinId.BROWN,
    SkinId.NUKER,
])
export const LOOK_COUNT = 4

const TEAM_SKINS = { 1: SkinId.RED, 2: SkinId.BLUE }

export function assignOutfits(players) {
    const colors = assignColors(players)
    const looks = assignLooks(players, colors)
    return new Map(
        players.map((p) => [
            p.id,
            {
                skin: TEAM_SKINS[p.team] ?? MULTIPLAYER_SKINS[colors.get(p.id)],
                look: looks.get(p.id),
            },
        ]),
    )
}

function assignColors(players) {
    const count = MULTIPLAYER_SKINS.length
    const used = new Array(count).fill(0)
    const colors = new Map()
    const give = (player, color) => {
        colors.set(player.id, color)
        used[color]++
    }
    const choosers = players.filter((p) => chose(p.color, count))
    for (const p of choosers) if (!used[p.color]) give(p, p.color)
    for (const p of choosers) if (!colors.has(p.id)) give(p, pickLeast(p.color, used))
    for (const p of players) if (!colors.has(p.id)) give(p, pickLeast(p.id - 1, used))
    return colors
}

function assignLooks(players, colors) {
    const looks = new Map()
    for (const p of players)
        if (Number.isInteger(p.look)) looks.set(p.id, p.look < LOOK_COUNT ? p.look : 0)
    for (const p of players) {
        if (looks.has(p.id)) continue
        const cost = new Array(LOOK_COUNT).fill(0)
        for (const other of players) {
            if (!looks.has(other.id) || other.team !== p.team) continue
            const twin = !p.team && colors.get(other.id) === colors.get(p.id)
            cost[looks.get(other.id)] += twin ? players.length : 1
        }
        looks.set(p.id, pickLeast(p.id - 1, cost))
    }
    return looks
}

function chose(value, count) {
    return Number.isInteger(value) && value < count
}

function pickLeast(preferred, counts) {
    const least = Math.min(...counts)
    let index = preferred % counts.length
    while (counts[index] !== least) index = (index + 1) % counts.length
    return index
}
