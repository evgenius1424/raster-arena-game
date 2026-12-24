import { WasmSim } from '@game/game-wasm'
import { createArena } from './arena.js'

export function record({ mapText, seed, levels, ticks }) {
    const inputs = []
    const drive = WasmSim.prototype.drive
    WasmSim.prototype.drive = function (id, keys, fire, aim, left, sw, scroll) {
        inputs.push([keys | (fire ? 16 : 0) | (left ? 32 : 0), aim, sw, scroll])
        return drive.call(this, id, keys, fire, aim, left, sw, scroll)
    }
    const arena = createArena({ mapText, seed })
    for (const level of levels) arena.addBot({ level })
    const n = levels.length
    const out = Buffer.alloc(8 + n * 4 + ticks * n * 15)
    let o = out.writeUInt32LE(n, 0)
    o = out.writeUInt32LE(ticks, o)
    for (const p of arena.players) o = out.writeUInt32LE(p.id, o)
    for (let t = 0; t < ticks; t++) {
        inputs.length = 0
        arena.step()
        inputs.forEach(([flags, aim, sw, scroll], i) => {
            const p = arena.players[i]
            o = out.writeUInt8(flags, o)
            o = out.writeFloatLE(aim, o)
            o = out.writeInt8(sw, o)
            o = out.writeInt8(scroll, o)
            o = out.writeFloatLE(p.x, o)
            o = out.writeFloatLE(p.y, o)
        })
    }
    WasmSim.prototype.drive = drive
    return { out, kills: arena.kills.length }
}
