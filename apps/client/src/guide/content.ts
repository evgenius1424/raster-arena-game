import { LEVELS } from '../bot/levels'
import { listThemes } from '../themes'
import { MAPS, MODES, THEME_NOTES } from '../ui/menu/catalog'

export type Weapon = { name: string; use: string }
export type GuideTheme = { id: string; name: string; note: string; weapons: string[] }

export const SITE = 'https://raster-arena.vercel.app'
export const SOURCE = 'https://github.com/evgenius1424/raster-arena-game'

export const SUMMARY =
    'Raster Arena is a free 2D arena shooter that runs in a desktop web browser. You open the page and press Enter, and you are fighting bots. To play with friends, you send them a link. There is nothing to install and no account.'

export const CONTROLS = [
    ['A, D', 'Run left and right'],
    ['W', 'Jump'],
    ['S', 'Crouch'],
    ['Mouse or arrow keys', 'Aim'],
    ['Left click or Space', 'Shoot'],
    ['Q, E, mouse wheel or 1 to 9', 'Switch weapon'],
    ['Tab', 'Scores'],
    ['N', 'Names above players'],
    ['H', 'Score bar and timer'],
    ['Esc', 'Menu'],
    ['Ctrl+K or ⌘K', 'Command menu'],
] as const

export const WEAPONS: Weapon[] = [
    { name: 'Melee', use: 'Touching range, 50 damage. It never runs out.' },
    { name: 'Machine gun', use: 'You spawn with it. Good for finishing someone who runs away.' },
    { name: 'Shotgun', use: 'Eleven pellets that hurt most up close.' },
    { name: 'Grenade launcher', use: 'Bounces off walls and floors. Use it on ledges below you.' },
    {
        name: 'Rocket launcher',
        use: 'Splash damage and a strong push. Aim at the floor near them.',
    },
    { name: 'Railgun', use: 'An instant shot across the map for 90 damage, then a long reload.' },
    { name: 'Plasma gun', use: 'A stream of small shots that fills a corridor.' },
    {
        name: 'Lightning gun',
        use: 'A short beam that hurts for as long as you hold it on someone.',
    },
    { name: 'BFG', use: 'The biggest blast, two shots, and 30 seconds until it returns.' },
]

export const TIPS = [
    'Hold jump and a direction. Each landing turns into a faster jump, up to six in a row.',
    'Jump onto a low ledge and jump again as you land. The second jump goes higher.',
    'Your own rocket hurts you half as much as it hurts others, so you can ride the blast to a high ledge.',
    'Most weapons come back 8 seconds after someone takes them. Learn the times and be there first.',
    'The boost item triples your damage for 18 seconds.',
]

export const QUESTIONS = [
    {
        q: 'Is Raster Arena free?',
        a: 'Yes. It has no ads, no purchases and no account, and you can read the source code on GitHub.',
    },
    {
        q: 'How do I play with friends?',
        a: 'Press I on the opening screen and send the link. Up to 8 players fit in a match. On a Mac, the link asks whether to open the app or play in the browser. Your browser hosts it, or a server does.',
    },
    {
        q: 'Can I play alone?',
        a: 'Yes. The game starts against bots, up to seven of them, and they run without a connection to a game server.',
    },
    {
        q: 'Does it work on a phone?',
        a: 'You need a keyboard to play. On a phone you can look at the themes and maps, watch the trailer and send the link to your computer. A friend’s invite opened on a phone does not join the match, so open it on a computer.',
    },
    {
        q: 'Which games is it like?',
        a: 'The weapons and item timing are close to Quake III Arena, seen from the side. Soldat and Teeworlds are nearby too. Raster Arena is a web page, so there is nothing to download first.',
    },
    {
        q: 'Can I play on an office or home network?',
        a: 'Yes. Download the source and run "npm run lan". It prints a link that anyone on the same network can open.',
    },
    {
        q: 'What is it built with?',
        a: 'The rules and physics are written in Rust and run as WebAssembly in the browser and natively on the server. PixiJS draws the picture, and WebRTC connects the players. The art is generated in code.',
    },
]

export { LEVELS, MAPS, MODES }

export function guideThemes(): GuideTheme[] {
    return listThemes().map(({ id, name, weaponName }) => ({
        id,
        name,
        note: THEME_NOTES[id] ?? '',
        weapons: WEAPONS.map((_, weapon) => weaponName(weapon)),
    }))
}
