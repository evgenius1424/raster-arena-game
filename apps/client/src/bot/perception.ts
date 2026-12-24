import type { Player } from '../game/player'

type Frame = ReturnType<typeof emptyFrame>

export interface Sighting extends Frame {
    id: number
    player: Player
}

const HISTORY = 48

export class Perception {
    private tick = 0
    private readonly tracks = new Map<number, { player: Player; frames: Frame[]; last: number }>()

    record(players: Player[], self: Player) {
        this.tick++
        for (const player of players) {
            if (player === self) continue
            let track = this.tracks.get(player.id)
            if (!track) {
                track = { player, frames: Array.from({ length: HISTORY }, emptyFrame), last: -1 }
                this.tracks.set(player.id, track)
            }
            const frame = track.frames[this.tick % HISTORY]
            frame.tick = this.tick
            frame.x = player.x
            frame.y = player.y
            frame.vx = player.velocityX
            frame.vy = player.velocityY
            frame.dead = player.dead
            frame.grounded = player.isOnGround()
            frame.crouch = player.crouch
            frame.facingLeft = player.facingLeft
            frame.weapon = player.currentWeapon
            frame.protected = player.spawnProtection > 0
            track.last = this.tick
        }
        for (const [id, track] of this.tracks) {
            if (track.last !== this.tick) this.tracks.delete(id)
        }
    }

    observe(delay: number) {
        const seen: Sighting[] = []
        const lag = Math.max(0, Math.min(HISTORY - 1, delay | 0))
        for (const track of this.tracks.values()) {
            const frame = track.frames[(this.tick - lag + HISTORY * 4) % HISTORY]
            if (frame.tick !== this.tick - lag) continue
            seen.push({ ...frame, id: track.player.id, player: track.player })
        }
        return seen
    }
}

function emptyFrame() {
    return {
        tick: -1,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        dead: true,
        grounded: false,
        crouch: false,
        facingLeft: false,
        weapon: 0,
        protected: false,
    }
}
