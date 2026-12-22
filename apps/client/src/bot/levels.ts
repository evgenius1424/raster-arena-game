export const LEVELS = [
    { id: 'potato', name: 'Potato', blurb: 'Mostly misses', words: ['easiest'] },
    { id: 'rookie', name: 'Rookie', blurb: 'Learning to aim', words: ['easy', 'beginner'] },
    { id: 'regular', name: 'Regular', blurb: 'A fair fight', words: ['medium', 'normal'] },
    { id: 'veteran', name: 'Veteran', blurb: 'Rarely wastes a shot', words: ['hard'] },
    { id: 'nightmare', name: 'Nightmare', blurb: 'No mercy', words: ['hardest', 'insane'] },
]
export const DEFAULT_LEVEL = LEVELS[1]!.id

const CALLSIGNS = ['Vex', 'Rune', 'Nyx', 'Kade', 'Juno', 'Orin', 'Sable', 'Wren', 'Pike', 'Lux']

export function isLevel(id: string | null): id is string {
    return LEVELS.some((level) => level.id === id)
}

export function levelOf(id: string) {
    return LEVELS.find((level) => level.id === id) ?? LEVELS[1]!
}

export function botName(level: string, index: number) {
    return `${levelOf(level).name} ${CALLSIGNS[index % CALLSIGNS.length]}`
}
