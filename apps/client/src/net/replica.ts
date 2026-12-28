import { prepareMovementInput, frameKeyMask } from '../game/input'
import { Physics } from '../game/physics'
import { Player } from '../game/player'
import { readHighlights } from '../game/replay'
import { getWasmModuleSync, wasmMemory } from '../wasm/client'
import type { EncodedMessage } from './protocol'

const CORRECTION_STRIDE = 3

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
        step(beforeTick?: () => void) {
            if (engine.prepare()) sync()
            beforeTick?.()
            const input = localPlayer.input
            prepareMovementInput(localPlayer, input)
            const stepped = engine.step(
                frameKeyMask(input),
                input.fire,
                input.aimAngle,
                input.facingLeft,
                input.weaponSwitch,
                input.weaponScroll,
            )
            if (stepped) {
                input.pitchDelta = 0
                input.weaponSwitch = -1
                input.weaponScroll = 0
            }
            sync()
        },
        remotePlayers: () => remoteList,
        rows: engine,
        // A view of WebAssembly memory, valid until the next step.
        packet() {
            const length = engine.write_packet()
            const start = engine.packet_ptr()
            return wasmMemory().u8.subarray(start, start + length) as EncodedMessage
        },
        resets: () => engine.resets(),
        highlights: () => readHighlights(engine),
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
        const count = engine.write_player_ids()
        const base = engine.player_ids_ptr() >> 2
        if (playersChanged(count, base)) updateRemotes(count, base)
        if (engine.read_player(localPlayer.id, Physics.stateOf(localPlayer)))
            Physics.adoptState(localPlayer)
        for (const player of remoteList) {
            if (!engine.read_player(player.id, Physics.stateOf(player))) continue
            Physics.adoptState(player)
        }
        smoothCorrections()
    }

    function playersChanged(count: number, base: number) {
        const { u32 } = wasmMemory()
        let others = 0
        for (let i = base; i < base + count; i++) {
            if (u32[i] === localPlayer.id) continue
            if (!remotes.has(u32[i])) return true
            others++
        }
        return others !== remotes.size
    }

    function updateRemotes(count: number, base: number) {
        const ids = [...wasmMemory().u32.subarray(base, base + count)]
        for (const id of [...remotes.keys()]) {
            if (ids.includes(id)) continue
            remotes.delete(id)
            onPlayerLeft(id)
        }
        for (const id of ids) {
            if (id === localPlayer.id || remotes.has(id)) continue
            const player = new Player()
            player.id = id
            remotes.set(id, player)
        }
        remoteList = [...remotes.values()]
    }

    function smoothCorrections() {
        const count = engine.write_corrections()
        const { f64 } = wasmMemory()
        const base = engine.corrections_ptr() >> 3
        correction = 0
        for (let at = base; at < base + count * CORRECTION_STRIDE; at += CORRECTION_STRIDE) {
            const id = f64[at]
            const player = id === localPlayer.id ? localPlayer : remotes.get(id)
            if (!player) continue
            const x = f64[at + 1]
            const y = f64[at + 2]
            player.visualCorrectionX += x
            player.visualCorrectionY += y
            correction = Math.max(correction, Math.sqrt(x * x + y * y))
        }
    }
}
