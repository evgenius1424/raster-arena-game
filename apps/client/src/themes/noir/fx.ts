import { FOUNDRY_FX, FOUNDRY_UI } from '../foundry/fx'
import type { FxStyle, UiTokens, ProjectileKind } from '../types'

export const NOIR_UI: UiTokens = {
    ...FOUNDRY_UI,
    panel: 0x14161b,
    panelEdge: 0xadb7bc,
    text: 0xf3efe4,
    dim: 0x828995,
    accent: 0xf1d6a5,
}

export const NOIR_FX: FxStyle = tuneLights()

function tuneLights() {
    const fx = structuredClone(FOUNDRY_FX)
    const colors = { rocket: 0xff621c, grenade: 0x42dc57, plasma: 0x00bfea, bfg: 0x31ed63 }
    for (const kind of Object.keys(colors) as ProjectileKind[]) {
        const shot = fx.projectile[kind]
        shot.glow = shot.trailColor = colors[kind]
        shot.glowSize *= 0.8
        if (shot.light) shot.light.power *= 0.65
        const blast = fx.explosion[kind]
        blast.light.power *= 0.6
        blast.fire = kind === 'grenade' ? 0xff8616 : colors[kind]
        blast.smoke = 0x363841
    }
    for (const light of Object.values(fx.muzzle)) light.power *= 0.7
    fx.rail.glow = colors.plasma
    fx.shaft.glow = 0x9133ee
    fx.dust = 0x5b6069
    fx.impact = 0xffac47
    return fx
}
