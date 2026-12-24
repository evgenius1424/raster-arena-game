import type { WasmReplay } from '@game/game-wasm'
import { assignOutfits } from '../core/outfits'
import { getWasmModuleSync } from '../wasm/client'
import { Map as ArenaMap } from './map'
import type { MatchSnapshot } from './match'
import { Physics } from './physics'
import { Player } from './player'

export const FEATS = Object.freeze([
    '',
    'Winning frag',
    'Double frag',
    'Triple frag',
    'Hit in mid-air',
    'Shot while flying',
    'From across the map',
    'With almost no health left',
    'From beyond the grave',
])

export type Replay = ReturnType<typeof createReplay>

export function createReplay(engine: WasmReplay) {
    const match: MatchSnapshot = JSON.parse(engine.match_json())
    const outfits = assignOutfits(match.players)
    const cast = [...engine.player_ids()].map(playerWithId)
    const nameOf = (id: number) => match.players.find((player) => player.id === id)?.name ?? '?'
    const find = (id: number) => cast.find((player) => player.id === id)!
    const attacker = find(engine.attacker())
    const victim = find(engine.victim())
    for (const player of cast) Object.assign(player, outfits.get(player.id))
    sync()

    return {
        attacker,
        victim,
        attackerName: nameOf(attacker.id),
        victimName: nameOf(victim.id),
        weapon: engine.weapon(),
        feat: FEATS[engine.feat()] ?? '',
        cast,
        others: cast.filter((player) => player !== attacker).map((player) => ({ player })),
        rows: engine,
        ticksToFrag: () => engine.kill_tick() + 1 - engine.tick(),
        step() {
            for (const player of cast) player.prevAimAngle = player.aimAngle
            const stepped = engine.step()
            if (stepped) sync()
            return stepped
        },
        rewind() {
            engine.rewind()
            sync()
        },
        code: (maxBytes: number) => engine.code(maxBytes),
        free: () => engine.free(),
    }

    function sync() {
        for (const player of cast) {
            if (!engine.read_player(player.id, Physics.stateOf(player))) continue
            Physics.adoptState(player)
            Physics.readControls(player)
        }
    }
}

export function openReplay(code: Uint8Array) {
    const engine = getWasmModuleSync().WasmReplay.open(ArenaMap.getText(), code)
    return engine ? createReplay(engine) : null
}

export function readHighlights(engine: {
    highlight_count(): number
    highlight(index: number): WasmReplay | undefined
}) {
    return Array.from({ length: engine.highlight_count() }, (_, index) =>
        createReplay(engine.highlight(index)!),
    )
}

function playerWithId(id: number) {
    const player = new Player()
    player.id = id
    return player
}
