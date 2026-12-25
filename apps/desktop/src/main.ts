import { app, BrowserWindow, ipcMain, Menu, session, shell } from 'electron'
import path from 'node:path'
import { findLink, gameAddress, HOME, SCHEME, webAddress } from './address.ts'
import { createBundle } from './bundle.ts'
import { readPreferences, savePreferences } from './preferences.ts'

const ONLINE_WAIT_MS = 6000
const PRIVACY = `${HOME}/privacy`
const CREDITS =
    'Crowd voices: Speech Commands by Pete Warden, Google (CC BY 4.0). Trumpet, accordion and harp: tonejs-instruments by Nicholaus P. Brosowsky (CC BY 3.0). All edited.'
const ALLOWED = new Set(['pointerLock', 'fullscreen', 'keyboardLock', 'clipboard-sanitized-write'])

const here = import.meta.dirname
const bundle = createBundle(
    app.isPackaged
        ? path.join(process.resourcesPath, 'game')
        : path.join(here, '../../client/dist'),
)

let win: BrowserWindow | null = null
let firstLink = findLink(process.argv)
let cancelVisit = () => {}

if (process.mas || app.requestSingleInstanceLock()) start()
else app.quit()

function start() {
    app.on('open-url', (event, link) => {
        event.preventDefault()
        openLink(link)
    })
    app.on('second-instance', (_event, args) => openLink(findLink(args)))
    app.on('window-all-closed', () => app.quit())
    app.on('web-contents-created', (_event, contents) => {
        contents.on('will-attach-webview', (event) => event.preventDefault())
    })
    void app.whenReady().then(() => {
        app.setAboutPanelOptions({ credits: CREDITS })
        if (app.isPackaged && !process.mas) app.setAsDefaultProtocolClient(SCHEME)
        Menu.setApplicationMenu(createMenu())
        limitPermissions()
        win = createWindow()
        visit(win, gameAddress(firstLink ?? '') ?? HOME)
    })
}

function openLink(link: string | null) {
    if (!win) {
        firstLink = link ?? firstLink
        return
    }
    const address = link && gameAddress(link)
    if (address) visit(win, address)
    if (win.isMinimized()) win.restore()
    win.focus()
}

function createWindow() {
    const window = new BrowserWindow({
        width: 1440,
        height: 900,
        minWidth: 800,
        minHeight: 500,
        fullscreen: readPreferences().fullscreen,
        backgroundColor: '#000000',
        title: app.name,
        webPreferences: {
            preload: path.join(here, 'preload.cjs'),
            autoplayPolicy: 'document-user-activation-required',
            spellcheck: false,
        },
    })
    const page = window.webContents

    ipcMain.on('fullscreen', (event) => (event.returnValue = window.isFullScreen()))
    ipcMain.on('toggle-fullscreen', () => window.setFullScreen(!window.isFullScreen()))
    window.on('enter-full-screen', () => fullscreenChanged(true))
    window.on('leave-full-screen', () => fullscreenChanged(false))
    window.on('page-title-updated', (event) => event.preventDefault())
    window.on('closed', () => (win = null))

    page.on('will-navigate', (event) => {
        event.preventDefault()
        const address = gameAddress(event.url)
        if (address) visit(window, address)
        else openInBrowser(event.url)
    })
    page.setWindowOpenHandler(({ url }) => {
        openInBrowser(url)
        return { action: 'deny' }
    })
    return window

    function fullscreenChanged(on: boolean) {
        savePreferences({ fullscreen: on })
        page.send('fullscreen', on)
    }
}

function visit(window: BrowserWindow, address: string) {
    cancelVisit()
    const page = window.webContents
    if (process.mas) return openBundle()
    const timer = setTimeout(fallBack, ONLINE_WAIT_MS)
    cancelVisit = () => {
        clearTimeout(timer)
        page.off('did-navigate', arrived)
    }
    page.on('did-navigate', arrived)
    bundle.drop()
    page.loadURL(address).catch((error) => {
        if (error.code !== 'ERR_ABORTED') fallBack()
    })

    function arrived(_event: unknown, _url: string, status: number) {
        if (status >= 400) fallBack()
        else cancelVisit()
    }

    function fallBack() {
        cancelVisit()
        openBundle()
    }

    function openBundle() {
        bundle.use()
        page.loadURL(address).catch((error) => console.error(error))
    }
}

function openInBrowser(link: string) {
    const address = webAddress(link)
    if (address) void shell.openExternal(address)
}

function limitPermissions() {
    session.defaultSession.setPermissionRequestHandler((_page, permission, answer, details) =>
        answer(isAllowed(permission, details.requestingUrl)),
    )
    session.defaultSession.setPermissionCheckHandler((_page, permission, origin) =>
        isAllowed(permission, origin),
    )
}

function isAllowed(permission: string, address: string) {
    return ALLOWED.has(permission) && URL.canParse(address) && new URL(address).origin === HOME
}

function createMenu() {
    return Menu.buildFromTemplate([
        ...(process.platform === 'darwin' ? [{ role: 'appMenu' } as const] : []),
        { role: 'editMenu' },
        {
            label: 'View',
            submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }],
        },
        { role: 'windowMenu' },
        {
            role: 'help',
            submenu: [
                { label: 'How to Play', click: () => openInBrowser(`${HOME}/guide`) },
                { label: 'Privacy Policy', click: () => openInBrowser(PRIVACY) },
            ],
        },
    ])
}
