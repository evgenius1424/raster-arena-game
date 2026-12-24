import { localStore } from './storage'

export const MAX_NAME_LENGTH = 24

const NAME_KEY = 'ra-name'
const OLD_GENERATED_NAME = /^player-[a-z0-9]{4}$/
const FIRST_WORDS =
    'Amber Brave Calm Clever Copper Daring Golden Iron Lucky Misty Nimble Quick Quiet Silver Swift Wild'.split(
        ' ',
    )
const SECOND_WORDS =
    'Badger Falcon Fox Heron Jackal Lynx Magpie Marten Moth Otter Owl Raven Stoat Tiger Viper Wolf'.split(
        ' ',
    )

let current: string | null = null

export function playerName() {
    current ??= readName()
    return current
}

export function savePlayerName(name: string) {
    const cleaned = cleanName(name)
    if (!cleaned) return playerName()
    current = cleaned
    localStore.setItem(NAME_KEY, cleaned)
    return current
}

export function cleanName(name: string) {
    const printable = name.replace(/[\p{Cc}\p{Bidi_Control}]/gu, '').trim()
    return [...printable].slice(0, MAX_NAME_LENGTH).join('').trim()
}

function readName() {
    const fromUrl = cleanName(new URLSearchParams(location.search).get('name') ?? '')
    if (fromUrl) return fromUrl
    const saved = cleanName(localStore.getItem(NAME_KEY) ?? '')
    if (saved && !OLD_GENERATED_NAME.test(saved)) return saved
    const generated = `${pick(FIRST_WORDS)} ${pick(SECOND_WORDS)}`
    localStore.setItem(NAME_KEY, generated)
    return generated
}

function pick(words: string[]) {
    return words[Math.floor(Math.random() * words.length)]!
}
