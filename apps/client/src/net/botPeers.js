import { NetworkClient } from './client'
import { Player } from '../game/player'
import { Physics } from '../game/physics'
import { World } from '../game/world'
import { Bot } from '../bot/bot'

export const BOT_TAG = ' (bot)'
export const MAX_ONLINE_BOTS = 6

const NAMES = ['Vex', 'Rook', 'Nyx', 'Kade', 'Juno', 'Orin', 'Sable', 'Wren']
const MSG_MATCH_CMD = 0x05
const MATCH_CMD_READY = 0x01
const MAX_CATCHUP = 3

export function isBotName(name) {
    return typeof name === 'string' && name.endsWith(BOT_TAG)
}

export function createBotPeers({ openLink, predict }) {
    const peers = []
    let nameIndex = 0

    async function add() {
        const player = new Player()
        const bot = new Bot({ difficulty: 'medium', player })
        const client = new NetworkClient()
        const name = `${NAMES[nameIndex++ % NAMES.length]}${BOT_TAG}`
        const peer = {
            player,
            bot,
            client,
            name,
            pending: { switch: -1, scroll: 0 },
            lastTick: null,
        }
        client.setLocalPlayer(player)
        client.setPredictor(predict)
        client.setHandlers({
            onMatch: (json) => voteReady(peer, json),
            onClose: () => remove(peer),
        })
        peers.push(peer)
        try {
            await client.connect({ username: name, ...(await openLink()) })
        } catch {
            remove(peer)
        }
    }

    function remove(peer) {
        const index = peers.indexOf(peer)
        if (index < 0) return
        peers.splice(index, 1)
        peer.client.disconnect()
    }

    function step(timestamp, ticks) {
        const tick = Math.floor(timestamp / Physics.getFrameMs())
        for (const peer of peers) {
            if (!peer.client.isActive()) continue
            stepPeer(peer, timestamp, tick, ticks)
        }
    }

    return {
        get count() {
            return peers.length
        },
        ids() {
            return peers.map((peer) => peer.player.id)
        },
        add,
        removeOne() {
            const peer = peers.at(-1)
            if (peer) remove(peer)
        },
        clear() {
            for (const peer of [...peers]) remove(peer)
        },
        step,
    }
}

function stepPeer(peer, timestamp, tick, ticks) {
    const { client, player, bot, pending } = peer
    client.flushSnapshots()
    const others = client.getRemotePlayers()
    const due = peer.lastTick === null ? 1 : Math.min(MAX_CATCHUP, tick - peer.lastTick)
    peer.lastTick = tick
    for (let i = 0; i < due; i++) bot.update([player, ...others])

    const input = player.input
    if (input.weaponSwitch >= 0) pending.switch = input.weaponSwitch
    pending.scroll += input.weaponScroll
    World.applyInput(player)
    const sent = client.sendInput(
        {
            tick: timestamp | 0,
            key_up: player.keyUp,
            key_down: player.keyDown,
            key_left: player.keyLeft,
            key_right: player.keyRight,
            mouse_down: input.fire,
            weapon_switch: pending.switch,
            weapon_scroll: pending.scroll,
            aim_angle: player.aimAngle,
            facing_left: player.facingLeft,
        },
        timestamp,
    )
    if (sent) {
        pending.switch = -1
        pending.scroll = 0
    }
    for (let i = 0; i < ticks; i++) {
        Physics.stepPlayers([player], 1)
        player.update()
    }
    client.updateInterpolation()
}

function voteReady(peer, json) {
    let state
    try {
        state = JSON.parse(json)
    } catch {
        return
    }
    if (state.phase !== 'warmup' && state.phase !== 'ended') return
    const me = state.players?.find((p) => p.id === peer.player.id)
    if (!me || me.ready) return
    peer.client.sendMatchCommand(new Uint8Array([MSG_MATCH_CMD, MATCH_CMD_READY, 1]))
}
