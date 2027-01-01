import { BUZZER_SOUND } from '../src/themes/buzzer/sound'
import { CHRISTMAS_SOUND } from '../src/themes/christmas/sound'
import { CORAL_SOUND } from '../src/themes/coral/sound'
import { FOUNDRY_SOUND } from '../src/themes/foundry/sound'
import { NOIR_SOUND } from '../src/themes/noir/sound'
import { FOLKLORE_SOUND } from '../src/themes/folklore/sound'
import { FORTISSIMO_SOUND } from '../src/themes/fortissimo/sound'
import { WEDDING_SOUND } from '../src/themes/wedding/sound'
import { PIZZA_SOUND } from '../src/themes/pizza/sound'
import { SAKURA_SOUND } from '../src/themes/sakura/sound'
import { WIZARD_SOUND } from '../src/themes/wizard/sound'
import { SOUND_IDS, type SoundId, type SoundPreset } from '../src/themes/types'
import { SAMPLE_RATE, biquadStatic, renderPreset } from '../src/audio/synth'

const THEMES: Record<string, Record<SoundId, SoundPreset>> = {
    foundry: FOUNDRY_SOUND,
    wizard: WIZARD_SOUND,
    noir: NOIR_SOUND,
    christmas: CHRISTMAS_SOUND,
    sakura: SAKURA_SOUND,
    folklore: FOLKLORE_SOUND,
    fortissimo: FORTISSIMO_SOUND,
    wedding: WEDDING_SOUND,
    buzzer: BUZZER_SOUND,
    coral: CORAL_SOUND,
    pizza: PIZZA_SOUND,
}

const only = process.argv[2]
const failures: string[] = []
let totalMs = 0

for (const [theme, table] of Object.entries(THEMES)) {
    if (only && only !== theme) continue
    console.log(`\n${theme}`)
    console.log(
        'id'.padEnd(18),
        'sec'.padStart(5),
        'peak'.padStart(6),
        'rms dB'.padStart(7),
        '>1k2%'.padStart(6),
        'ms'.padStart(5),
    )
    for (const id of SOUND_IDS) {
        const preset = table[id]
        if (!preset) {
            failures.push(`${theme}.${id} missing`)
            continue
        }
        if (!preset.voices.length) continue
        const started = performance.now()
        const data = renderPreset(preset, { variant: 1 })
        const ms = performance.now() - started
        totalMs += ms
        const stats = measure(data)
        if (!Number.isFinite(stats.peak)) failures.push(`${theme}.${id} has NaN`)
        if (stats.peak < 0.02) failures.push(`${theme}.${id} is nearly silent`)
        if (stats.peak > 0.999) failures.push(`${theme}.${id} clips`)
        if (preset.loop && stats.seam > 0.05)
            failures.push(`${theme}.${id} loop seam ${stats.seam.toFixed(3)}`)
        console.log(
            id.padEnd(18),
            (data.length / SAMPLE_RATE).toFixed(2).padStart(5),
            stats.peak.toFixed(2).padStart(6),
            stats.rmsDb.toFixed(1).padStart(7),
            (stats.high * 100).toFixed(0).padStart(6),
            ms.toFixed(1).padStart(5),
        )
    }
}

console.log(`\nrender total ${totalMs.toFixed(0)} ms`)
if (failures.length) {
    console.log(failures.join('\n'))
    process.exit(1)
}

function measure(data: Float32Array) {
    let peak = 0
    let sum = 0
    for (const s of data) {
        peak = Math.max(peak, Math.abs(s))
        sum += s * s
    }
    const rms = Math.sqrt(sum / Math.max(1, data.length))
    const high = data.slice()
    biquadStatic(high, 'highpass', 1200, 0.707)
    biquadStatic(high, 'highpass', 1200, 0.707)
    let hsum = 0
    for (const s of high) hsum += s * s
    const seam = Math.abs(data[0]! - data[data.length - 1]!)
    return { peak, rmsDb: 20 * Math.log10(rms || 1e-9), high: hsum / (sum || 1), seam }
}
