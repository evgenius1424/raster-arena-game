import type { Player } from '../game/player'

export type Sighting = ReturnType<typeof emptySighting>

interface Track {
    id: number
    history: Sighting[]
    last: number
}

const HISTORY = 48

export class Perception {
    private tick = 0
    private readonly tracks: Track[] = []
    private readonly seen: Sighting[] = []

    record(players: Player[], self: Player) {
        this.tick++
        for (let i = 0; i < players.length; i++) {
            const player = players[i]
            if (player === self) continue
            const track = this.trackOf(player)
            const sighting = track.history[this.tick % HISTORY]
            sighting.tick = this.tick
            sighting.x = player.x
            sighting.y = player.y
            sighting.vx = player.velocityX
            sighting.vy = player.velocityY
            sighting.dead = player.dead
            sighting.grounded = player.isOnGround()
            sighting.crouch = player.crouch
            sighting.facingLeft = player.facingLeft
            sighting.weapon = player.currentWeapon
            sighting.protected = player.spawnProtection > 0
            track.last = this.tick
        }
        for (let i = this.tracks.length - 1; i >= 0; i--) {
            if (this.tracks[i].last !== this.tick) this.tracks.splice(i, 1)
        }
    }

    // The list and its sightings are reused, so read them within the same tick.
    observe(delay: number) {
        const { seen, tracks } = this
        const lag = Math.max(0, Math.min(HISTORY - 1, delay | 0))
        let count = 0
        for (let i = 0; i < tracks.length; i++) {
            const sighting = tracks[i].history[(this.tick - lag + HISTORY * 4) % HISTORY]
            if (sighting.tick === this.tick - lag) seen[count++] = sighting
        }
        seen.length = count
        return seen
    }

    private trackOf(player: Player) {
        const { tracks } = this
        for (let i = 0; i < tracks.length; i++) if (tracks[i].id === player.id) return tracks[i]
        const history = Array.from({ length: HISTORY }, () => emptySighting(player))
        const track = { id: player.id, history, last: -1 }
        tracks.push(track)
        return track
    }
}

function emptySighting(player: Player) {
    return {
        id: player.id,
        player,
        tick: -1,
        x: 0.5,
        y: 0.5,
        vx: 0.5,
        vy: 0.5,
        dead: true,
        grounded: false,
        crouch: false,
        facingLeft: false,
        weapon: 0,
        protected: false,
    }
}
