import { applyMovementInput, frameKeyMask, KeyBit } from '../game/input'
import { Physics } from '../game/physics'
import { Player } from '../game/player'
import { getWasmModuleSync } from '../wasm/client'
import type { WasmPlayerState } from '@game/game-wasm'
import type { EncodedMessage, SimEvent } from './protocol'

export type Replica = ReturnType<typeof createReplica>

interface ReplicaOptions {
    mapText: string
    mapName: string
    tickRate: number
    localPlayer: Player
    onPlayerLeft?(id: number): void
}

export function createReplica({
    mapText,
    mapName,
    tickRate,
    localPlayer,
    onPlayerLeft = () => {},
}: ReplicaOptions) {
    const { WasmReplica } = getWasmModuleSync()
    const engine = new WasmReplica(mapText, mapName, tickRate, localPlayer.id)
    const remotes = new Map<number, Player>()
    let remoteList: Player[] = []
    let correction = 0

    return {
        receive: (bytes: Uint8Array) => engine.receive(bytes),
        step() {
            const input = localPlayer.input
            applyMovementInput(localPlayer, input)
            input.pitchDelta = 0
            const stepped = engine.step(
                frameKeyMask(input),
                input.fire,
                localPlayer.aimAngle,
                localPlayer.facingLeft,
                input.weaponSwitch,
                input.weaponScroll,
            )
            if (stepped) {
                input.weaponSwitch = -1
                input.weaponScroll = 0
            }
            sync()
        },
        remotePlayers: () => remoteList,
        packet: () => engine.packet() as EncodedMessage,
        takeEvents: (): SimEvent[] => engine.take_events(),
        projectiles: () => engine.projectiles(),
        itemTimers: () => engine.item_timers(),
        resets: () => engine.resets(),
        matchVersion: () => engine.match_version(),
        matchJson: () => engine.match_json(),
        tick: () => engine.tick(),
        stats: () => ({
            tick: engine.tick(),
            ticksAhead: engine.ticks_ahead(),
            recoveries: engine.recoveries(),
            correction,
        }),
        free: () => engine.free(),
    }

    function sync() {
        const ids = [...engine.player_ids()].filter((id) => id !== localPlayer.id)
        if (ids.length !== remotes.size || ids.some((id) => !remotes.has(id))) updateRemotes(ids)
        Physics.adoptState(localPlayer, (state) => engine.read_player(localPlayer.id, state))
        for (const player of remoteList) {
            Physics.adoptState(player, (state) => {
                if (!engine.read_player(player.id, state)) return false
                readControls(player, state)
                return true
            })
        }
        smoothCorrections()
    }

    function updateRemotes(ids: number[]) {
        for (const id of [...remotes.keys()]) {
            if (ids.includes(id)) continue
            remotes.delete(id)
            onPlayerLeft(id)
        }
        for (const id of ids) {
            if (remotes.has(id)) continue
            const player = new Player()
            player.id = id
            remotes.set(id, player)
        }
        remoteList = [...remotes.values()]
    }

    function smoothCorrections() {
        const corrections = engine.take_corrections()
        correction = 0
        for (let i = 0; i < corrections.length; i += 3) {
            const [id, x, y] = corrections.subarray(i, i + 3)
            const player = id === localPlayer.id ? localPlayer : remotes.get(id)
            if (!player) continue
            player.visualCorrectionX += x
            player.visualCorrectionY += y
            correction = Math.max(correction, Math.hypot(x, y))
        }
    }
}

function readControls(player: Player, state: WasmPlayerState) {
    const keys = state.key_mask()
    player.keyUp = (keys & KeyBit.UP) !== 0
    player.keyDown = (keys & KeyBit.DOWN) !== 0
    player.keyLeft = (keys & KeyBit.LEFT) !== 0
    player.keyRight = (keys & KeyBit.RIGHT) !== 0
    const turned = player.facingLeft !== state.facing_left()
    player.facingLeft = state.facing_left()
    player.prevAimAngle = turned ? state.aim_angle() : player.aimAngle
    player.aimAngle = state.aim_angle()
}
