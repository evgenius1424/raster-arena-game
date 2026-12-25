import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { SCHEME } from '../src/address.ts'

const NAME = 'Raster Arena'
const MIN_MACOS = '13.0'
const NOT_IN_THE_GAME = new Set(['lab.html', 'guide.html', 'trailer.mp4', 'trailer.jpg'])

const desktop = path.join(import.meta.dirname, '..')
const root = path.join(desktop, '../..')
const out = path.join(desktop, 'dist/native')
const app = path.join(out, `${NAME}.app`)
const contents = path.join(app, 'Contents')
const resources = path.join(contents, 'Resources')
const { version } = JSON.parse(fs.readFileSync(path.join(desktop, 'package.json'), 'utf8'))

run('npm', ['run', 'build', '-w', '@game/client'])
fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(path.join(contents, 'MacOS'), { recursive: true })
fs.cpSync(path.join(root, 'apps/client/dist'), path.join(resources, 'game'), {
    recursive: true,
    filter: (file) => !NOT_IN_THE_GAME.has(path.basename(file)),
})
fs.copyFileSync(path.join(desktop, 'native/bridge.js'), path.join(resources, 'bridge.js'))
fs.copyFileSync(path.join(desktop, 'icon/icon.icns'), path.join(resources, 'icon.icns'))
compile()
writeInfo()
run('codesign', ['--force', '--options', 'runtime', '--sign', process.env.IDENTITY ?? '-', app])
console.log(app)

function compile() {
    const sources = fs
        .readdirSync(path.join(desktop, 'native'))
        .filter((file) => file.endsWith('.swift'))
        .map((file) => path.join(desktop, 'native', file))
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

function run(command: string, args: string[]) {
    execFileSync(command, args, { cwd: root, stdio: 'inherit' })
}
