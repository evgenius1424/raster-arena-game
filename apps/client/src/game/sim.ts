import { getWasmModuleSync } from '../wasm/client'
import { applyMovementInput, frameKeyMask } from './input'
import { Map as ArenaMap } from './map'
import { Physics } from './physics'
import type { Player } from './player'
import type { Outfit } from '../core/playerOutfit'
import type { MatchSnapshot } from './match'

export type Sim = ReturnType<typeof createSim>

export function createSim({ seed = Math.random() } = {}) {
    const { WasmSim } = getWasmModuleSync()
    const tickRate = Math.round(1000 / Physics.getTickMs())
    const engine = new WasmSim(ArenaMap.getText(), 'local', String(seed), tickRate)
    const players: Player[] = []
    let resets = engine.resets()

    return {
        join(player: Player, name: string) {
            const id = player.id
            if (!engine.join(id, name)) return false
            players.push(player)
            readPlayer(player)
            return true
        },
        rename: (id: number, name: string) => engine.rename(id, name),
        setOutfit: (id: number, { look, color }: Outfit) => engine.set_outfit(id, look, color),
        leave(player: Player) {
            engine.leave(player.id)
            const index = players.indexOf(player)
            if (index >= 0) players.splice(index, 1)
        },
        rows: engine,
        step() {
            for (const player of players) drive(player)
            engine.step()
            sync()
        },
        sync,
        cut: (ticks: number) => engine.cut(ticks).slice(),
        clipTicks: (clip: Uint8Array) => engine.clip_ticks(clip),
        play(clip: Uint8Array) {
            engine.play(clip)
            sync()
        },
        stopReplay: () => engine.stop(),
        ticksLeft: () => engine.ticks_left(),
        checksum: () => engine.checksum(),
        takeReset() {
            const changed = engine.resets() !== resets
            resets = engine.resets()
            return changed
        },
        loadMap() {
            engine.load_map(ArenaMap.getText(), 'local')
            sync()
        },
        restart() {
            engine.restart()
            sync()
        },
        setRecipe(mode: string, timeLimitS: number, fragLimit: number) {
            engine.set_recipe(mode, timeLimitS, fragLimit)
            sync()
        },
        setReady: (id: number, ready: boolean) => engine.set_ready(id, ready),
        place(player: Player, x: number, y: number) {
            engine.place(player.id, x, y)
            readPlayer(player)
        },
        equip(player: Player, weaponId: number) {
            engine.equip(player.id, weaponId)
            readPlayer(player)
        },
        matchVersion: () => engine.match_version(),
        matchState: (): MatchSnapshot => JSON.parse(engine.match_json()),
    }

    function sync() {
        for (const player of players) readPlayer(player)
    }

    function readPlayer(player: Player) {
        if (engine.read_player(player.id, Physics.stateOf(player))) Physics.adoptState(player)
    }

    function drive(player: Player) {
        const input = player.input
        applyMovementInput(player, input)
        input.pitchDelta = 0
        engine.drive(
            player.id,
            frameKeyMask(input),
            input.fire,
            player.aimAngle,
            player.facingLeft,
            input.weaponSwitch,
            input.weaponScroll,
        )
        input.weaponSwitch = -1
        input.weaponScroll = 0
    }
}
