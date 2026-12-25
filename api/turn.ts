const CREDENTIAL_TTL_SECONDS = 6 * 60 * 60
const FALLBACK_ICE_SERVERS = [
    { urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] },
]

export async function GET() {
    const keyId = process.env.CLOUDFLARE_TURN_KEY_ID
    const token = process.env.CLOUDFLARE_TURN_API_TOKEN
    if (!keyId || !token) return json({ iceServers: FALLBACK_ICE_SERVERS, relay: false })

    try {
        const response = await fetch(
            `https://rtc.live.cloudflare.com/v1/turn/keys/${keyId}/credentials/generate-ice-servers`,
            {
                method: 'POST',
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ ttl: CREDENTIAL_TTL_SECONDS }),
            },
        )
        if (!response.ok) throw new Error(`cloudflare ${response.status}`)
        const { iceServers } = await response.json()
        return json({ iceServers, relay: true })
    } catch (err) {
        console.error('turn credentials failed', err)
        return json({ iceServers: FALLBACK_ICE_SERVERS, relay: false })
    }
}

function json(body: unknown) {
    return new Response(JSON.stringify(body), {
        headers: {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store',
            'Access-Control-Allow-Origin': 'raster-arena-game://raster-arena.vercel.app',
        },
    })
}
