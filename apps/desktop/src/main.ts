import { app, BrowserWindow, ipcMain, Menu, session, shell } from 'electron'
import path from 'node:path'
import { gameAddress, HOME, webAddress } from './address.ts'
import { serveBundle } from './bundle.ts'
import { readPreferences, savePreferences } from './preferences.ts'

const PRIVACY = `${HOME}/privacy`
const CREDITS =
    'Crowd voices: Speech Commands by Pete Warden, Google (CC BY 4.0). Trumpet, accordion and harp: tonejs-instruments by Nicholaus P. Brosowsky (CC BY 3.0). All edited.'
const ALLOWED = new Set(['pointerLock', 'fullscreen', 'keyboardLock', 'clipboard-sanitized-write'])

const here = import.meta.dirname
const game = app.isPackaged
    ? path.join(process.resourcesPath, 'game')
    : path.join(here, '../../client/dist')

let win: BrowserWindow | null = null
let firstLink: string | null = null

start()

function start() {
    app.on('open-url', (event, link) => {
        event.preventDefault()
        openLink(link)
    })
    app.on('window-all-closed', () => app.quit())
    app.on('web-contents-created', (_event, contents) => {
        contents.on('will-attach-webview', (event) => event.preventDefault())
    })
    void app.whenReady().then(() => {
        app.setAboutPanelOptions({ credits: CREDITS })
        serveBundle(game)
        Menu.setApplicationMenu(createMenu())
        limitPermissions()
        win = createWindow()
        visit(win, gameAddress(firstLink ?? '') ?? HOME)
    })
}

function openLink(link: string) {
    if (!win) {
        firstLink = link
        return
    }
    const address = gameAddress(link)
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
    window.webContents.loadURL(address).catch((error) => {
        if (error.code !== 'ERR_ABORTED') console.error(error)
    })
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
        { role: 'appMenu' },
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
