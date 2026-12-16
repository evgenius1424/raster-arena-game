import { aimPitch, frameKeyMask } from './input'

export const RECORD_VERSION = 1
export const RecordFlag = Object.freeze({
    FIRE: 16,
    GROUNDED: 32,
    CROUCH: 64,
    FACING_LEFT: 128,
    DEAD: 256,
})

export function createRecorder({ map, tickMillis }) {
    const streams = new Map()
    let tick = 0
    return {
        capture(players, isBot) {
            tick++
            for (const player of players) {
                let stream = streams.get(player.id)
                if (!stream) {
                    stream = { id: player.id, bot: !!isBot(player), frames: [] }
                    streams.set(player.id, stream)
                }
                stream.frames.push(encodeFrame(player, tick))
            }
        },
        get ticks() {
            return tick
        },
        toJSON() {
            return {
                version: RECORD_VERSION,
                map,
                tickMillis,
                ticks: tick,
                fields: ['tick', 'x', 'y', 'vx', 'vy', 'flags', 'pitch', 'weapon', 'health'],
                streams: [...streams.values()],
            }
        },
        download() {
            const blob = new Blob([JSON.stringify(this.toJSON())], { type: 'application/json' })
            const link = document.createElement('a')
            link.href = URL.createObjectURL(blob)
            link.download = `raster-record-${map}-${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}.json`
            link.click()
            URL.revokeObjectURL(link.href)
        },
    }
}

function encodeFrame(player, tick) {
    const flags =
        frameKeyMask(player.input) |
        (player.input.fire ? RecordFlag.FIRE : 0) |
        (player.isOnGround() ? RecordFlag.GROUNDED : 0) |
        (player.crouch ? RecordFlag.CROUCH : 0) |
        (player.facingLeft ? RecordFlag.FACING_LEFT : 0) |
        (player.dead ? RecordFlag.DEAD : 0)
    return [
        tick,
        round(player.x),
        round(player.y),
        round(player.velocityX),
        round(player.velocityY),
        flags,
        Math.round(aimPitch(player) * 1000) / 1000,
        player.currentWeapon,
        player.health,
    ]
}

function round(value) {
    return Math.round(value * 100) / 100
}
