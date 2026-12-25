import { packager, type Options } from '@electron/packager'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { SCHEME } from '../src/address.ts'

export const NAME = 'Raster Arena'
export const BUNDLE_ID = 'app.vercel.raster-arena'
export const desktop = path.join(import.meta.dirname, '..')
export const root = path.join(desktop, '../..')

const NOT_IN_THE_GAME = new Set(['lab.html', 'guide.html', 'trailer.mp4', 'trailer.jpg'])

export async function pack({ out, extendInfo, ...options }: Partial<Options> & { out: string }) {
    const game = path.join(out, 'game')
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
        extendInfo: {
            LSSupportsGameMode: true,
            NSLocalNetworkUsageDescription: 'Connects you to friends playing on the same network.',
            ...(extendInfo as object),
        },
        ...options,
    })
    fs.rmSync(game, { recursive: true })
    return path.join(folder!, `${NAME}.app`)
}

export function findIdentity(kind: string) {
    if (process.platform !== 'darwin') return null
    const found = execFileSync('security', ['find-identity', '-v']).toString()
    return found.match(new RegExp(`"(${kind}: [^"]+)"`))?.[1] ?? null
}

export function run(command: string, args: string[]) {
    execFileSync(command, args, { cwd: root, stdio: 'inherit' })
}
