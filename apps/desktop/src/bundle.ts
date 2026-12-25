import { net, protocol } from 'electron'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { HOME } from './address.ts'

export function createBundle(folder: string) {
    return {
        use() {
            if (!protocol.isProtocolHandled('https')) protocol.handle('https', respond)
        },
        drop() {
            if (protocol.isProtocolHandled('https')) protocol.unhandle('https')
        },
    }

    function respond(request: Request) {
        const { origin, pathname } = new URL(request.url)
        if (origin !== HOME || pathname.startsWith('/api/'))
            return net.fetch(request, { bypassCustomProtocolHandlers: true })
        const file = bundledFile(folder, pathname)
        if (!file) return new Response(null, { status: 404 })
        return net.fetch(pathToFileURL(file).href).catch(() => new Response(null, { status: 404 }))
    }
}

function bundledFile(folder: string, pathname: string) {
    const file = path.join(folder, pathname === '/' ? 'index.html' : decodeURIComponent(pathname))
    return file.startsWith(folder + path.sep) ? file : null
}
