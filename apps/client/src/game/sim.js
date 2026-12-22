import { getWasmModuleSync } from '../wasm/client'
import { applyMovementInput, frameKeyMask } from './input'
import { Map as ArenaMap } from './map'
import { Physics } from './physics'

export function createSim({ seed = Math.random() } = {}) {
    const { WasmSim } = getWasmModuleSync()
    const tickRate = Math.round(1000 / Physics.getTickMs())
    const engine = new WasmSim(ArenaMap.getText(), 'local', String(seed), tickRate)
    const players = new Map()
    let resets = engine.resets()

    return {
        join(player, name) {
            const id = player.id
            if (!engine.join(id, name)) return false
            players.set(id, player)
            readPlayer(id, player)
            return true
        },
        rename: (id, name) => engine.rename(id, name),
        setOutfit: (id, { look, color }) => engine.set_outfit(id, look, color),
        leave(player) {
            engine.leave(player.id)
            players.delete(player.id)
        },
        step() {
            for (const [id, player] of players) drive(id, player)
            const events = engine.step()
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
        setRecipe(mode, timeLimitS, fragLimit) {
            engine.set_recipe(mode, timeLimitS, fragLimit)
            sync()
        },
        setReady: (id, ready) => engine.set_ready(id, ready),
        place(player, x, y) {
            engine.place(player.id, x, y)
            readPlayer(player.id, player)
        },
        equip(player, weaponId) {
            engine.equip(player.id, weaponId)
            readPlayer(player.id, player)
        },
        itemTimers: () => engine.item_timers(),
        matchVersion: () => engine.match_version(),
        matchState: () => JSON.parse(engine.match_json()),
    }

    function sync() {
        for (const [id, player] of players) readPlayer(id, player)
    }

    function readPlayer(id, player) {
        player.id = id
        Physics.adoptState(player, (state) => engine.read_player(id, state))
    }

    function drive(id, player) {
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
