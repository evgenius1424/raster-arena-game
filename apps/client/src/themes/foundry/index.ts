import type { ThemePack } from '../types'
import { bakeFoundryMap } from './map'
import { foundryFarBackground } from './background'

export const foundry: ThemePack = {
    id: 'foundry',
    name: 'Neon Foundry',
    renderMode: 'pixel',
    clearColor: 0x07080d,
    parallax: 0.35,
    bakeMap: bakeFoundryMap,
    farBackground: foundryFarBackground,
}
