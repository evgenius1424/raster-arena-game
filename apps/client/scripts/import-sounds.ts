import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

interface SoundCut {
    src: string
    out: string
    start?: number
    length?: number
    fade?: number
    gain?: number
    highpass?: number
    lowpass?: number
}

const [manifestPath, sourceDir = '.'] = process.argv.slice(2)
if (!manifestPath) {
    console.error('usage: node --import tsx scripts/import-sounds.ts <manifest.json> [source dir]')
    process.exit(1)
}

const OUT = 'public/sounds'
const manifest: SoundCut[] = JSON.parse(readFileSync(manifestPath, 'utf8'))

for (const entry of manifest) {
    const out = join(OUT, entry.out)
    mkdirSync(dirname(out), { recursive: true })
    const filters = [
        `atrim=start=${entry.start ?? 0}:duration=${entry.length ?? 2}`,
        'asetpts=PTS-STARTPTS',
        'silenceremove=start_periods=1:start_threshold=-48dB',
        entry.highpass ? `highpass=f=${entry.highpass}` : null,
        entry.lowpass ? `lowpass=f=${entry.lowpass}` : null,
        `afade=t=out:st=${Math.max(0, (entry.length ?? 2) - (entry.fade ?? 0.15))}:d=${entry.fade ?? 0.15}`,
        `volume=${entry.gain ?? 0}dB`,
        'alimiter=limit=0.89:level=false',
    ].filter((filter) => filter !== null)
    execFileSync('ffmpeg', [
        '-y',
        '-loglevel',
        'error',
        '-i',
        join(sourceDir, entry.src),
        '-ac',
        '1',
        '-ar',
        '44100',
        '-af',
        filters.join(','),
        '-c:a',
        'pcm_s16le',
        out,
    ])
    console.log(`wrote ${out}`)
}
