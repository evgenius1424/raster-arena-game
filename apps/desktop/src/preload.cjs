const { contextBridge, ipcRenderer } = require('electron')

let fullscreen = ipcRenderer.sendSync('fullscreen')

ipcRenderer.on('fullscreen', (_event, on) => {
    fullscreen = on
    window.dispatchEvent(new Event('desktopfullscreen'))
})

contextBridge.exposeInMainWorld('desktop', {
    isFullscreen: () => fullscreen,
    toggleFullscreen: () => ipcRenderer.send('toggle-fullscreen'),
})
