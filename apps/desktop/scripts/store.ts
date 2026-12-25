import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { BUNDLE_ID, desktop, findIdentity, NAME, pack, root, run } from './pack.ts'

const STORE_PROFILE = process.env.STORE_PROFILE
const SIGNALING = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']

const UNUSED_PERMISSIONS = [
    'NSAudioCaptureUsageDescription',
    'NSBluetoothAlwaysUsageDescription',
    'NSBluetoothPeripheralUsageDescription',
    'NSCameraUsageDescription',
    'NSMicrophoneUsageDescription',
]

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
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'raster-arena-'))
const entitlements = path.join(temporary, 'entitlements.plist')
fs.writeFileSync(entitlements, sandbox())

const app = await pack({
    out,
    platform: 'mas',
    arch: STORE_PROFILE ? 'universal' : 'arm64',
    extendInfo: { ElectronTeamID: team },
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

if (installer) {
    const upload = path.join(out, 'Raster-Arena.pkg')
    run('xattr', ['-cr', app])
    run('productbuild', ['--component', app, '/Applications', '--sign', installer, upload])
    console.log(`${upload}\nReady to upload to App Store Connect.`)
} else {
    console.log(`${app}\nA sandboxed test build for this Mac. Set STORE_PROFILE for the store.`)
}

function need(kind: string) {
    const found = findIdentity(kind)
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
