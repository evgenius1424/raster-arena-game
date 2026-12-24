import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer, type AddressInfo } from 'node:net'
import { networkInterfaces } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { styleText } from 'node:util'
import type { Plugin } from 'vite'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLIENT = path.join(ROOT, 'apps/client')
const TARGET = path.resolve(ROOT, process.env.CARGO_TARGET_DIR ?? 'target')
const CLIENT_OUT = path.join(TARGET, 'lan-client')
const SERVER_BIN = path.join(
    TARGET,
    'release',
    `raster-arena-server${process.platform === 'win32' ? '.exe' : ''}`,
)

interface Match {
    title: string
    search: URLSearchParams
}

interface GameServer {
    port: number
    process: ChildProcess
    log(): string
}

type PlatformCommands = Partial<Record<NodeJS.Platform, [command: string, ...args: string[]]>>

const FIRST_PORT = Number(process.env.PORT) || 8080
const PORT_TRIES = 20
const PLAY_PATH = '/play'
const ROOM_CODE = 'local'
const PLAYERS_POLL_MS = 2000
const SERVER_START_MS = 10000
const VIRTUAL_INTERFACE = /^(utun|tun|tap|docker|br-|veth|virbr|vmnet|vboxnet|bridge|awdl|llw)/i

const match = await setUp()
const server = await startServer()
const port = await serveClient(server.port, match)
const links = lanAddresses().map(({ name, address }) => ({
    name,
    url: `http://${address}:${port}${PLAY_PATH}`,
}))
const shareUrl = links[0]?.url ?? `http://localhost:${port}${PLAY_PATH}`

process.on('SIGINT', quit)
process.on('SIGTERM', quit)
server.process.on('exit', () => fail(`The game server stopped.\n${server.log()}`))
printInvite(copy(shareUrl))
listenForKeys()
watchPlayers()

async function setUp() {
    if (!existsSync(path.join(ROOT, 'node_modules/vite'))) {
        step('Installing packages')
        run('npm', ['install'])
    }
    const match = await readMatch(process.argv.slice(2).join(' '))
    if (spawnSync('cargo', ['--version']).status !== 0) {
        fail('The game server needs Rust. Install it from https://rustup.rs and try again.')
    }
    step('Building the server (the first time takes a few minutes)')
    run('cargo', ['build', '--release', '--quiet', '-p', 'raster-arena-server'])
    step('Building the game')
    const { build } = await import('vite')
    process.chdir(CLIENT)
    process.env.VITE_SERVER_URL = '/'
    await build({
        root: CLIENT,
        logLevel: 'error',
        build: { outDir: CLIENT_OUT, emptyOutDir: true },
    })
    return match
}

async function readMatch(query: string): Promise<Match> {
    const { tsImport } = await import('tsx/esm/api')
    const {
        MAPS,
        MODES,
        onlineMode,
        parseQuickStart,
    }: typeof import('../apps/client/src/ui/menu/catalog') = await tsImport(
        '../apps/client/src/ui/menu/catalog.ts',
        import.meta.url,
    )
    const wanted = query ? parseQuickStart(`${query} online`, []) : {}
    if (!wanted) fail(`Could not read "${query}". Try: npm run lan team spire 3 bots`)
    const mode = MODES.find(({ id }) => id === onlineMode(wanted.mode ?? 'ffa'))!
    const map = MAPS.find(({ id }) => id === (wanted.map ?? 'crucible'))!
    const search = new URLSearchParams({
        join: ROOM_CODE,
        via: 'server',
        mode: mode.id,
        mapfile: map.id,
    })
    if (wanted.bots) search.set('fill', String(wanted.bots + 1))
    if (wanted.level) search.set('level', wanted.level)
    const bots = wanted.bots
        ? `, ${wanted.bots} bot${wanted.bots > 1 ? 's' : ''} until others join`
        : ''
    return { title: `${mode.name} on ${map.name}${bots}`, search }
}

async function startServer(): Promise<GameServer> {
    const port = (await freePort(0))!
    let output = ''
    const child = spawn(SERVER_BIN, {
        cwd: ROOT,
        env: { ...process.env, PORT: String(port) },
        stdio: ['ignore', 'pipe', 'pipe'],
    })
    const keep = (chunk: Buffer | string) => (output = (output + chunk).slice(-4000))
    child.stdout.on('data', keep)
    child.stderr.on('data', keep)
    child.on('error', (err) => keep(err.message))
    process.on('exit', () => child.kill())

    const deadline = Date.now() + SERVER_START_MS
    while (!(await readHealth(port))) {
        if (child.exitCode !== null || Date.now() > deadline) {
            fail(`The game server did not start.\n${output}`)
        }
        await new Promise((resolve) => setTimeout(resolve, 100))
    }
    return { port, process: child, log: () => output }
}

async function serveClient(serverPort: number, match: Match) {
    const { preview } = await import('vite')
    const port = await firstFreePort()
    const proxied = { target: `http://127.0.0.1:${serverPort}`, xfwd: true }
    await preview({
        root: CLIENT,
        logLevel: 'error',
        build: { outDir: CLIENT_OUT },
        plugins: [playRedirect(match.search)],
        preview: {
            host: '0.0.0.0',
            port,
            strictPort: true,
            allowedHosts: true,
            proxy: { '/rtc': proxied, '/health': proxied },
        },
    })
    return port
}

function playRedirect(search: URLSearchParams): Plugin {
    return {
        name: 'lan-play-redirect',
        configurePreviewServer(site) {
            site.middlewares.use((req, res, next) => {
                if (req.url?.split('?')[0] !== PLAY_PATH) return next()
                res.writeHead(302, { Location: `/?${search}`, 'Cache-Control': 'no-store' })
                res.end()
            })
        },
    }
}

function lanAddresses() {
    return Object.entries(networkInterfaces())
        .flatMap(([name, entries]) => (entries ?? []).map((entry) => ({ name, ...entry })))
        .filter((entry) => entry.family === 'IPv4' && !entry.internal)
        .filter((entry) => !entry.address.startsWith('169.254.'))
        .sort(
            (a, b) =>
                Number(VIRTUAL_INTERFACE.test(a.name)) - Number(VIRTUAL_INTERFACE.test(b.name)),
        )
}

async function firstFreePort(): Promise<number> {
    for (let port = FIRST_PORT; port < FIRST_PORT + PORT_TRIES; port++) {
        if (await freePort(port)) return port
    }
    fail(`Ports ${FIRST_PORT} to ${FIRST_PORT + PORT_TRIES - 1} are all in use.`)
}

function freePort(port: number): Promise<number | null> {
    return new Promise((resolve) => {
        const probe = createServer()
        probe.once('error', () => resolve(null))
        probe.listen(port, '0.0.0.0', () => {
            const { port: found } = probe.address() as AddressInfo
            probe.close(() => resolve(found))
        })
    })
}

function printInvite(copied: boolean) {
    const row = (label: string, value: string) =>
        console.log(`  ${styleText('dim', label.padEnd(9))}${value}`)
    console.log(`\n  ${styleText('bold', 'RASTER ARENA')}  ${match.title}\n`)
    row('Share', styleText(['bold', 'cyan'], shareUrl) + (copied ? '  copied' : ''))
    for (const { name, url } of links.slice(1)) row('Or', `${url}  ${styleText('dim', name)}`)
    if (!links.length) row('', 'No network found, so only this computer can open the link.')
    console.log(`\n  Anyone on the same network can open it and join. Up to 8 players.`)
    if (process.stdin.isTTY) {
        console.log(`  ${styleText('dim', 'Enter opens the game, C copies the link, Q stops.')}`)
    }
    console.log()
}

function listenForKeys() {
    if (!process.stdin.isTTY) return
    process.stdin.setRawMode(true)
    process.stdin.setEncoding('utf8')
    process.stdin.on('data', (key: string) => {
        if (key === '\r' || key === '\n') openBrowser(shareUrl)
        else if (key.toLowerCase() === 'c') copy(shareUrl)
        else if (key.toLowerCase() === 'q' || key === '\u0003') quit()
    })
}

function watchPlayers() {
    let shown: number | null = null
    setInterval(async () => {
        const players = (await readHealth(server.port))?.players
        if (players === undefined || players === shown) return
        shown = players
        const line = `  ${styleText('dim', 'Players'.padEnd(9))}${players || 'waiting for the first one'}`
        process.stdout.write(process.stdout.isTTY ? `\r\x1b[K${line}` : `${line}\n`)
    }, PLAYERS_POLL_MS)
}

async function readHealth(port: number): Promise<{ players: number } | null> {
    try {
        const response = await fetch(`http://127.0.0.1:${port}/health`)
        return await response.json()
    } catch {
        return null
    }
}

function copy(text: string) {
    const commands: PlatformCommands = {
        darwin: ['pbcopy'],
        win32: ['clip'],
    }
    const [command, ...args] = commands[process.platform] ?? ['xclip', '-selection', 'clipboard']
    return spawnSync(command, args, { input: text, timeout: 1000 }).status === 0
}

function openBrowser(url: string) {
    const commands: PlatformCommands = {
        darwin: ['open', url],
        win32: ['cmd', '/c', 'start', '', url],
    }
    const [command, ...args] = commands[process.platform] ?? ['xdg-open', url]
    spawn(command, args, { stdio: 'ignore', detached: true })
        .on('error', () => {})
        .unref()
}

function step(text: string) {
    console.log(`  ${styleText('dim', text)}`)
}

function run(command: string, args: string[]) {
    const shell = process.platform === 'win32'
    if (spawnSync(command, args, { cwd: ROOT, stdio: 'inherit', shell }).status !== 0) {
        fail(`${command} ${args[0]} failed.`)
    }
}

function fail(message: string): never {
    console.error(`\n  ${styleText('red', message)}\n`)
    process.exit(1)
}

function quit() {
    server.process.removeAllListeners('exit')
    console.log('\n  Match closed.\n')
    process.exit(0)
}
