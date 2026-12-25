import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { SCHEME } from '../src/address.ts'

const NAME = 'Raster Arena'
const MIN_MACOS = '13.0'
const NOTARY_PROFILE = process.env.NOTARY_PROFILE
const NOT_IN_THE_GAME = new Set(['lab.html', 'guide.html', 'trailer.mp4', 'trailer.jpg'])
const DMG_WINDOW = { width: 660, height: 428, iconSize: 104, textSize: 13 }
const DMG_ICONS = {
    app: { x: 178, y: 205 },
    applications: { x: 488, y: 205 },
}

const release = process.argv[2] === 'release'
const identity = developerId()
if (release && !(identity && NOTARY_PROFILE)) {
    throw new Error('A release needs a Developer ID Application certificate and NOTARY_PROFILE.')
}

const desktop = path.join(import.meta.dirname, '..')
const root = path.join(desktop, '../..')
const out = path.join(desktop, 'dist')
const app = path.join(out, `${NAME}.app`)
const image = path.join(out, 'Raster-Arena.dmg')
const contents = path.join(app, 'Contents')
const resources = path.join(contents, 'Resources')
const { version } = JSON.parse(fs.readFileSync(path.join(desktop, 'package.json'), 'utf8'))

run('npm', ['run', 'build', '-w', '@game/client'])
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(path.join(contents, 'MacOS'), { recursive: true })
copyResources()
compile()
writeInfo()
sign(app, '--options', 'runtime')
makeDiskImage()
if (release) notarize()
console.log(image)
console.log(release ? 'Signed and notarized: it opens on any Mac.' : 'For this Mac only.')

function copyResources() {
    fs.cpSync(path.join(root, 'apps/client/dist'), path.join(resources, 'game'), {
        recursive: true,
        filter: (file) => !NOT_IN_THE_GAME.has(path.basename(file)),
    })
    fs.copyFileSync(path.join(desktop, 'native/bridge.js'), path.join(resources, 'bridge.js'))
    fs.copyFileSync(path.join(desktop, 'icon/icon.icns'), path.join(resources, 'icon.icns'))
}

function compile() {
    const native = path.join(desktop, 'native')
    const files = fs.readdirSync(native).filter((file) => file.endsWith('.swift'))
    const sources = files.map((file) => path.join(native, file))
    const slices = ['arm64', 'x86_64'].map((arch) => {
        const slice = path.join(out, arch)
        const target = `${arch}-apple-macos${MIN_MACOS}`
        run('xcrun', ['swiftc', '-O', '-wmo', '-target', target, '-o', slice, ...sources])
        return slice
    })
    const binary = path.join(contents, 'MacOS', NAME)
    run('lipo', ['-create', '-output', binary, ...slices])
    run('strip', ['-x', binary])
    slices.forEach((slice) => fs.rmSync(slice))
}

function writeInfo() {
    const info = {
        CFBundleName: NAME,
        CFBundleExecutable: NAME,
        CFBundleIdentifier: 'app.vercel.raster-arena',
        CFBundlePackageType: 'APPL',
        CFBundleShortVersionString: version,
        CFBundleVersion: version,
        CFBundleIconFile: 'icon',
        CFBundleURLTypes: [{ CFBundleURLName: NAME, CFBundleURLSchemes: [SCHEME] }],
        LSMinimumSystemVersion: MIN_MACOS,
        LSApplicationCategoryType: 'public.app-category.action-games',
        LSSupportsGameMode: true,
        NSHighResolutionCapable: true,
        NSPrincipalClass: 'NSApplication',
        NSLocalNetworkUsageDescription: 'Connects you to friends playing on the same network.',
    }
    const file = path.join(contents, 'Info.plist')
    fs.writeFileSync(file, JSON.stringify(info))
    run('plutil', ['-convert', 'xml1', file])
}

function makeDiskImage() {
    const folder = path.join(out, 'image')
    const background = path.join(folder, '.background')
    const staging = path.join(out, 'staging.dmg')
    fs.mkdirSync(background, { recursive: true })
    run('ditto', [app, path.join(folder, `${NAME}.app`)])
    fs.symlinkSync('/Applications', path.join(folder, 'Applications'))
    fs.copyFileSync(
        path.join(desktop, 'dmg/background.tiff'),
        path.join(background, 'background.tiff'),
    )
    run('hdiutil', [
        'create',
        '-volname',
        NAME,
        '-srcfolder',
        folder,
        '-fs',
        'HFS+',
        '-format',
        'UDRW',
        staging,
    ])
    fs.rmSync(folder, { recursive: true })
    styleDiskImage(staging)
    run('hdiutil', ['convert', staging, '-format', 'ULFO', '-o', image])
    fs.rmSync(staging)
    if (identity) sign(image)
}

function styleDiskImage(dmg: string) {
    const device = attachDiskImage(dmg)
    try {
        const right = 200 + DMG_WINDOW.width
        const bottom = 140 + DMG_WINDOW.height
        const script = [
            'tell application "Finder"',
            `    tell disk "${NAME}"`,
            '        open',
            '        set current view of container window to icon view',
            '        set toolbar visible of container window to false',
            '        set statusbar visible of container window to false',
            `        set the bounds of container window to {200, 140, ${right}, ${bottom}}`,
            '        set viewOptions to the icon view options of container window',
            '        set arrangement of viewOptions to not arranged',
            `        set icon size of viewOptions to ${DMG_WINDOW.iconSize}`,
            `        set text size of viewOptions to ${DMG_WINDOW.textSize}`,
            '        set background picture of viewOptions to file ".background:background.tiff"',
            `        set position of item "${NAME}.app" of container window to {${DMG_ICONS.app.x}, ${DMG_ICONS.app.y}}`,
            `        set position of item "Applications" of container window to {${DMG_ICONS.applications.x}, ${DMG_ICONS.applications.y}}`,
            '        close',
            '        open',
            '        update without registering applications',
            '        delay 1',
            '        close',
            '    end tell',
            'end tell',
        ].join('\n')
        run('osascript', ['-e', script])
    } finally {
        run('hdiutil', ['detach', device])
    }
}

function attachDiskImage(dmg: string) {
    const output = execFileSync(
        'hdiutil',
        ['attach', '-readwrite', '-noverify', '-noautoopen', dmg],
        { cwd: root },
    )
    const match = output.toString().match(/^(\/dev\/disk\S+)/m)
    if (!match) throw new Error(`Could not find attached device for ${dmg}.`)
    return match[1]
}

function notarize() {
    run('xcrun', ['notarytool', 'submit', image, '--keychain-profile', NOTARY_PROFILE!, '--wait'])
    run('xcrun', ['stapler', 'staple', image])
}

function sign(file: string, ...options: string[]) {
    const timestamp = identity ? ['--timestamp'] : []
    run('codesign', ['--force', ...options, ...timestamp, '--sign', identity ?? '-', file])
}

function developerId() {
    if (process.platform !== 'darwin') return null
    const found = execFileSync('security', ['find-identity', '-v', '-p', 'codesigning'])
    return found.toString().match(/"(Developer ID Application: [^"]+)"/)?.[1] ?? null
}

function run(command: string, args: string[]) {
    execFileSync(command, args, { cwd: root, stdio: 'inherit' })
}
