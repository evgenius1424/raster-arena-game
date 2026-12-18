export function buildIceServers() {
    const configured = globalThis?.__NFK_ICE_SERVERS__
    if (Array.isArray(configured) && configured.length > 0) {
        return configured
    }
    return [{ urls: ['stun:stun.l.google.com:19302'] }]
}

export function waitForIceGatheringComplete(peerConnection) {
    if (peerConnection.iceGatheringState === 'complete') {
        return Promise.resolve()
    }
    return new Promise((resolve) => {
        const onChange = () => {
            if (peerConnection.iceGatheringState === 'complete') {
                peerConnection.removeEventListener('icegatheringstatechange', onChange)
                resolve()
            }
        }
        peerConnection.addEventListener('icegatheringstatechange', onChange)
    })
}

export function waitForDataChannelOpen(dataChannel) {
    if (dataChannel.readyState === 'open') {
        return Promise.resolve()
    }
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('RTC datachannel open timeout')), 15000)
        dataChannel.addEventListener(
            'open',
            () => {
                clearTimeout(timeout)
                resolve()
            },
            { once: true },
        )
        dataChannel.addEventListener(
            'close',
            () => {
                clearTimeout(timeout)
                reject(new Error('RTC datachannel closed before open'))
            },
            { once: true },
        )
        dataChannel.addEventListener(
            'error',
            () => {
                clearTimeout(timeout)
                reject(new Error('RTC datachannel error before open'))
            },
            { once: true },
        )
    })
}
