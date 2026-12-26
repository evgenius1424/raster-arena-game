import type { SoundId, SoundPreset } from '../themes/types'
import { hit, low, note, run, score } from './score'

type Cues = Pick<
    Record<SoundId, SoundPreset>,
    | 'respawn'
    | 'pickupHealth5'
    | 'pickupHealth25'
    | 'pickupHealth50'
    | 'pickupMega'
    | 'pickupArmor'
    | 'pickupArmorHeavy'
    | 'pickupWeapon'
    | 'pickupBoost'
    | 'boostFire'
    | 'boostWarn'
    | 'boostEnd'
    | 'itemRespawn'
    | 'itemRespawnBig'
    | 'hit'
    | 'kill'
    | 'matchStart'
    | 'countdownTick'
    | 'fight'
    | 'clockWarn'
    | 'readyUp'
    | 'leadTaken'
    | 'leadLost'
    | 'matchEnd'
    | 'teleportIn'
    | 'teleportOut'
    | 'uiTick'
>

interface Players {
    lead: string
    bell: string
    accent: string
    tick: string
}

export function cues({ lead, bell, accent, tick }: Players): Cues {
    return {
        respawn: score(
            0.57,
            ...run(lead, [62, 69, 74, 78], 0.06),
            note(bell, 81, 0.4, { delay: 0.24 }),
        ),
        pickupHealth5: score(0.39, ...run(lead, [81, 86], 0.05)),
        pickupHealth25: score(0.52, ...run(lead, [74, 81], 0.055)),
        pickupHealth50: score(0.55, ...run(lead, [74, 78, 81], 0.055)),
        pickupMega: score(
            0.66,
            ...run(lead, [62, 69, 74, 78, 81, 86], 0.055),
            note(bell, 86, 0.4, { delay: 0.33 }),
            low('timpani', 41, 0.5),
        ),
        pickupArmor: score(0.67, hit(accent, 0.5), ...run(lead, [57, 64], 0.06)),
        pickupArmorHeavy: score(
            0.88,
            hit(accent, 0.6),
            low('timpani', 41, 0.5),
            ...run(lead, [50, 57, 64], 0.06),
            note(bell, 74, 0.35, { delay: 0.18 }),
        ),
        pickupWeapon: score(0.5, hit(accent, 0.4), ...run(lead, [69, 76], 0.07)),
        pickupBoost: score(
            0.82,
            low('timpani', 41, 0.6),
            ...run(lead, [69, 74, 78, 81, 86], 0.055),
            ...[78, 81, 86].map((pitch) => note(bell, pitch, 0.3, { delay: 0.28 })),
        ),
        boostFire: score(0.76, hit(accent, 0.4), note(bell, 81, 0.4, { seconds: 0.25 })),
        boostWarn: score(0.72, ...run(bell, [81, 76], 0.12, { seconds: 0.3 })),
        boostEnd: score(0.62, ...run(lead, [81, 76, 69], 0.1)),
        itemRespawn: score(0.61, ...run(bell, [74, 81], 0.06)),
        itemRespawnBig: score(0.75, low('timpani', 41, 0.4), ...run(bell, [66, 74, 81], 0.08)),
        hit: { ...score(0.49, note(bell, 86, 0.8, { seconds: 0.14 })), limit: 3 },
        kill: {
            ...score(
                0.76,
                hit(accent, 0.35),
                note(lead, 69, 0.4),
                note(lead, 74, 0.6, { delay: 0.05 }),
                note(bell, 81, 0.6, { delay: 0.11 }),
            ),
            limit: 2,
        },
        matchStart: score(
            0.59,
            ...run('timpani', [41, 41, 41], 0.24, { root: true, gain: 0.7 }),
            ...run(lead, [62, 69, 74], 0.24),
            ...[78, 81].map((pitch) => note(bell, pitch, 0.4, { delay: 0.48 })),
        ),
        countdownTick: score(0.56, hit(tick, 0.5), note(lead, 74, 0.5, { seconds: 0.3 })),
        fight: score(
            0.76,
            hit('granCassa', 0.4),
            low('timpani', 41, 0.7),
            ...[62, 69, 74, 78].map((pitch) => note(lead, pitch, 0.4)),
            note(bell, 86, 0.4),
        ),
        clockWarn: score(0.62, hit(tick, 0.7), hit(tick, 0.7, 0.2)),
        readyUp: score(0.55, ...run(lead, [74, 81], 0.07)),
        leadTaken: score(
            0.59,
            ...run(lead, [69, 74, 78], 0.08),
            note(bell, 86, 0.5, { delay: 0.24 }),
        ),
        leadLost: score(0.59, ...run(lead, [78, 74, 69], 0.13)),
        matchEnd: score(
            0.51,
            ...run(lead, [62, 69, 74, 78, 81], 0.12),
            low('timpani', 41, 0.6, { delay: 0.6 }),
            ...[74, 81, 86].map((pitch) => note(bell, pitch, 0.4, { delay: 0.6 })),
        ),
        teleportIn: score(0.51, ...run(lead, [62, 69, 74, 78, 86], 0.035)),
        teleportOut: score(0.51, ...run(lead, [86, 78, 74, 69, 62], 0.035)),
        uiTick: { ...score(0.34, hit(tick, 0.7)), limit: 2 },
    }
}
