import { packager } from '@electron/packager'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { SCHEME } from '../src/address.ts'

const NAME = 'Raster Arena'
const BUNDLE_ID = 'app.vercel.raster-arena'
const STORE_PROFILE = process.env.STORE_PROFILE
const SIGNALING = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']

const UNUSED_PERMISSIONS = [
    'NSAudioCaptureUsageDescription',
    'NSBluetoothAlwaysUsageDescription',
    'NSBluetoothPeripheralUsageDescription',
    'NSCameraUsageDescription',
    'NSMicrophoneUsageDescription',
]
const NOT_IN_THE_GAME = new Set(['lab.html', 'guide.html', 'trailer.mp4', 'trailer.jpg'])

const desktop = path.join(import.meta.dirname, '..')
const root = path.join(desktop, '../..')
const settings = path.join(root, 'apps/client/.env')
if (fs.existsSync(settings)) process.loadEnvFile(settings)
for (const name of SIGNALING) {
    if (!process.env[name]) throw new Error(`Set ${name} in apps/client/.env, as on the website.`)
}

const distribution = need('Apple Distribution')
const team = distribution.match(/\((\w+)\)$/)![1]!
const identity = STORE_PROFILE ? distribution : need('Apple Development')
const installer = STORE_PROFILE && need('3rd Party Mac Developer Installer')
const out = path.join(desktop, 'store/dist')
const game = path.join(out, 'game')
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'raster-arena-'))
const entitlements = path.join(temporary, 'entitlements.plist')
fs.writeFileSync(entitlements, sandbox())

run('npm', ['run', 'build', '-w', '@game/client'])
fs.rmSync(out, { recursive: true, force: true })
fs.cpSync(path.join(root, 'apps/client/dist'), game, {
    recursive: true,
    filter: (file) => !NOT_IN_THE_GAME.has(path.basename(file)),
})

const [folder] = await packager({
    dir: desktop,
    out,
    name: NAME,
    appBundleId: BUNDLE_ID,
    appCategoryType: 'public.app-category.action-games',
    icon: path.join(desktop, 'icon/icon.icns'),
    extraResource: [game, path.join(root, 'LICENSE')],
    ignore: (file) => !!file && !/^\/(package\.json|src(\/(?!.*\.test\.ts$).*)?)$/.test(file),
    protocols: [{ name: NAME, schemes: [SCHEME] }],
    platform: 'mas',
    arch: STORE_PROFILE ? 'universal' : 'arm64',
    extendInfo: {
        ElectronTeamID: team,
        LSSupportsGameMode: true,
        NSLocalNetworkUsageDescription: 'Connects you to friends playing on the same network.',
    },
    afterExtract: [({ buildPath }) => dropUnusedPermissions(buildPath)],
    osxSign: {
        identity,
        type: STORE_PROFILE ? 'distribution' : 'development',
        provisioningProfile: STORE_PROFILE,
        preEmbedProvisioningProfile: !!STORE_PROFILE,
        preAutoEntitlements: !!STORE_PROFILE,
        continueOnError: false,
        optionsForFile: (file) => ({
            hardenedRuntime: false,
            ...(!file.includes('.app/') && { entitlements }),
        }),
    },
})
fs.rmSync(temporary, { recursive: true })
fs.rmSync(game, { recursive: true })
const app = path.join(folder!, `${NAME}.app`)

if (installer) {
    const upload = path.join(out, 'Raster-Arena.pkg')
    run('xattr', ['-cr', app])
    run('chmod', ['-R', 'a+rX', app])
    run('productbuild', ['--component', app, '/Applications', '--sign', installer, upload])
    console.log(`${upload}\nReady to upload to App Store Connect.`)
} else {
    console.log(`${app}\nA sandboxed test build for this Mac. Set STORE_PROFILE for the store.`)
}

function need(kind: string) {
    const identities = execFileSync('security', ['find-identity', '-v']).toString()
    const found = identities.match(new RegExp(`"(${kind}: [^"]+)"`))?.[1]
    if (!found) throw new Error(`The store build of ${NAME} needs a "${kind}" certificate.`)
    return found
}

function dropUnusedPermissions(folder: string) {
    const info = path.join(folder, 'Electron.app/Contents/Info.plist')
    for (const name of UNUSED_PERMISSIONS) run('plutil', ['-remove', name, info])
}

function sandbox() {
    return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>com.apple.security.app-sandbox</key>
    <true/>
    <key>com.apple.security.network.client</key>
    <true/>
    <key>com.apple.security.network.server</key>
    <true/>
    <key>com.apple.security.application-groups</key>
    <array>
        <string>${team}.${BUNDLE_ID}</string>
    </array>
</dict>
</plist>
`
}

function run(command: string, args: string[]) {
    execFileSync(command, args, { cwd: root, stdio: 'inherit' })
}
