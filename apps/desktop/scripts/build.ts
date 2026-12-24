import { packager } from '@electron/packager'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { SCHEME } from '../src/address.ts'

const NAME = 'Raster Arena'
const NOTARY_PROFILE = process.env.NOTARY_PROFILE
const NOT_IN_THE_GAME = new Set(['lab.html', 'guide.html', 'trailer.mp4', 'trailer.jpg'])

const desktop = path.join(import.meta.dirname, '..')
const root = path.join(desktop, '../..')
const out = path.join(desktop, 'dist')
const game = path.join(out, 'game')
const arch = process.argv[2] === 'x64' ? 'x64' : 'arm64'

run('npm', ['run', 'build', '-w', '@game/client'])
fs.rmSync(out, { recursive: true, force: true })
fs.cpSync(path.join(root, 'apps/client/dist'), game, {
    recursive: true,
    filter: (file) => !NOT_IN_THE_GAME.has(path.basename(file)),
})

const identity = developerId()
const [folder] = await packager({
    dir: desktop,
    out,
    platform: 'darwin',
    arch,
    name: NAME,
    appBundleId: 'app.vercel.raster-arena',
    appCategoryType: 'public.app-category.action-games',
    icon: path.join(desktop, 'icon/icon.icns'),
    extraResource: game,
    ignore: (file) => !!file && !/^\/(package\.json|src(\/(?!.*\.test\.ts$).*)?)$/.test(file),
    protocols: [{ name: NAME, schemes: [SCHEME] }],
    extendInfo: {
        LSSupportsGameMode: true,
        NSLocalNetworkUsageDescription: 'Connects you to friends playing on the same network.',
    },
    ...(identity && { osxSign: { identity } }),
    ...(identity && NOTARY_PROFILE && { osxNotarize: { keychainProfile: NOTARY_PROFILE } }),
})
fs.rmSync(game, { recursive: true })

const app = path.join(folder!, `${NAME}.app`)
if (process.platform === 'darwin') {
    if (!identity) run('codesign', ['--force', '--deep', '--sign', '-', app])
    makeDiskImage()
}
console.log(app)
console.log(status())

function makeDiskImage() {
    const contents = path.join(out, 'image')
    fs.mkdirSync(contents)
    run('ditto', [app, path.join(contents, `${NAME}.app`)])
    fs.symlinkSync('/Applications', path.join(contents, 'Applications'))
    const image = path.join(out, `Raster-Arena-${arch}.dmg`)
    run('hdiutil', ['create', '-volname', NAME, '-srcfolder', contents, '-format', 'ULFO', image])
    fs.rmSync(contents, { recursive: true })
}

function developerId() {
    if (process.platform !== 'darwin') return null
    const found = execFileSync('security', ['find-identity', '-v', '-p', 'codesigning'])
    return found.toString().match(/"(Developer ID Application: [^"]+)"/)?.[1] ?? null
}

function status() {
    if (!identity) return 'Not signed: it opens on this Mac, but other Macs block it.'
    if (!NOTARY_PROFILE) return 'Signed but not notarized: other Macs still warn about it.'
    return 'Signed and notarized: it opens on any Mac.'
}

function run(command: string, args: string[]) {
    execFileSync(command, args, { cwd: root, stdio: 'inherit' })
}
