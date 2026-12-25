import fs from 'node:fs'
import path from 'node:path'
import { desktop, findIdentity, NAME, pack, run } from './pack.ts'

const NOTARY_PROFILE = process.env.NOTARY_PROFILE

const out = path.join(desktop, 'dist')
const release = process.argv[2] === 'release'
const arch = release ? 'universal' : 'arm64'
const identity = findIdentity('Developer ID Application')
if (release && !(identity && NOTARY_PROFILE)) {
    throw new Error('A release needs a Developer ID Application certificate and NOTARY_PROFILE.')
}

const app = await pack({
    out,
    platform: 'darwin',
    arch,
    ...(identity && { osxSign: { identity } }),
    ...(identity && NOTARY_PROFILE && { osxNotarize: { keychainProfile: NOTARY_PROFILE } }),
})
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
    const image = path.join(out, 'Raster-Arena.dmg')
    run('hdiutil', ['create', '-volname', NAME, '-srcfolder', contents, '-format', 'ULFO', image])
    fs.rmSync(contents, { recursive: true })
    if (!identity) return
    run('codesign', ['--sign', identity, '--timestamp', image])
    if (!NOTARY_PROFILE) return
    run('xcrun', ['notarytool', 'submit', image, '--keychain-profile', NOTARY_PROFILE, '--wait'])
    run('xcrun', ['stapler', 'staple', image])
}

function status() {
    if (!identity) return 'Not signed: it opens on this Mac, but other Macs block it.'
    if (!NOTARY_PROFILE) return 'Signed but not notarized: other Macs still warn about it.'
    return 'Signed and notarized: it opens on any Mac.'
}
