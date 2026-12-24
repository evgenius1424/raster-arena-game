import { getWasmModuleSync } from '../wasm/client'
import { applyMovementInput, frameKeyMask } from './input'
import { Map as ArenaMap } from './map'
import { Physics } from './physics'
import type { Player } from './player'
import type { Outfit } from '../core/playerOutfit'
import type { SimEvent } from '../net/protocol'
import type { MatchSnapshot } from './match'

export type Sim = ReturnType<typeof createSim>

export function createSim({ seed = Math.random() } = {}) {
    const { WasmSim } = getWasmModuleSync()
    const tickRate = Math.round(1000 / Physics.getTickMs())
    const engine = new WasmSim(ArenaMap.getText(), 'local', String(seed), tickRate)
    const players = new Map<number, Player>()
    let resets = engine.resets()

    return {
        join(player: Player, name: string) {
            const id = player.id
            if (!engine.join(id, name)) return false
            players.set(id, player)
            readPlayer(id, player)
            return true
        },
        rename: (id: number, name: string) => engine.rename(id, name),
        setOutfit: (id: number, { look, color }: Outfit) => engine.set_outfit(id, look, color),
        leave(player: Player) {
            engine.leave(player.id)
            players.delete(player.id)
        },
        step() {
            for (const [id, player] of players) drive(id, player)
            const events: SimEvent[] = engine.step()
            sync()
            return events
        },
        sync,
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
            readPlayer(player.id, player)
        },
        equip(player: Player, weaponId: number) {
            engine.equip(player.id, weaponId)
            readPlayer(player.id, player)
        },
        itemTimers: () => engine.item_timers(),
        matchVersion: () => engine.match_version(),
        matchState: (): MatchSnapshot => JSON.parse(engine.match_json()),
    }

    function sync() {
        for (const [id, player] of players) readPlayer(id, player)
    }

    function readPlayer(id: number, player: Player) {
        player.id = id
        Physics.adoptState(player, (state) => engine.read_player(id, state))
    }

    function drive(id: number, player: Player) {
        const input = player.input
        applyMovementInput(player, input)
        input.pitchDelta = 0
        engine.drive(
            id,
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
