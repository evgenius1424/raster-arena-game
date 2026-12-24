import { NetworkClient, type ConnectOptions, type Predictor } from './client'
import { createInputSender, type InputSender } from './inputSender'
import { encodeReady } from './protocol'
import { Player } from '../game/player'
import type { MatchSnapshot } from '../game/match'
import { Physics } from '../game/physics'
import { applyInput } from '../game/input'
import { Bot } from '../bot/bot'
import { botName } from '../bot/levels'

const BOT_TAG = ' (bot)'
export const MAX_ONLINE_BOTS = 6

const MAX_CATCHUP = 3

export type BotPeers = ReturnType<typeof createBotPeers>

interface BotPeer {
    player: Player
    bot: Bot
    client: NetworkClient
    nameIndex: number
    sender: InputSender
    lastTick: number | null
}

interface BotPeerOptions {
    openLink(): Promise<Omit<ConnectOptions, 'username'>>
    predict: Predictor
    level(): string
}

export function isBotName(name: string) {
    return name.endsWith(BOT_TAG)
}

export function createBotPeers({ openLink, predict, level }: BotPeerOptions) {
    const peers: BotPeer[] = []
    let added = 0

    async function add() {
        const player = new Player()
        const bot = new Bot({ level: level(), player })
        const client = new NetworkClient()
        const nameIndex = added++
        const peer: BotPeer = {
            player,
            bot,
            client,
            nameIndex,
            sender: createInputSender(client, player),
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
            await client.connect({ username: peerName(peer), ...(await openLink()) })
        } catch {
            remove(peer)
        }
    }

    function remove(peer: BotPeer) {
        const index = peers.indexOf(peer)
        if (index < 0) return
        peers.splice(index, 1)
        peer.client.disconnect()
    }

    function applyLevel() {
        for (const peer of peers) {
            peer.bot.setLevel(level())
            peer.client.rename(peerName(peer))
        }
    }

    function step(timestamp: number, ticks: number) {
        const tick = Math.floor(timestamp / Physics.getTickMs())
        for (const peer of peers) {
            if (!peer.client.isActive()) continue
            stepPeer(peer, tick, ticks)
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
        applyLevel,
        step,
    }
}

function peerName({ bot, nameIndex }: BotPeer) {
    return `${botName(bot.level, nameIndex)}${BOT_TAG}`
}

function stepPeer(peer: BotPeer, tick: number, ticks: number) {
    const { client, player, bot, sender } = peer
    client.flushSnapshots()
    const others = client.getRemotePlayers()
    const due = peer.lastTick === null ? 1 : Math.min(MAX_CATCHUP, tick - peer.lastTick)
    peer.lastTick = tick
    for (let i = 0; i < due; i++) bot.update([player, ...others])

    sender.collect()
    applyInput(player)
    sender.send(ticks)
    for (let i = 0; i < ticks; i++) {
        Physics.stepPlayers([player], 1)
        player.update()
    }
    client.updateInterpolation()
}

function voteReady(peer: BotPeer, json: string) {
    let state: Partial<MatchSnapshot>
    try {
        state = JSON.parse(json)
    } catch {
        return
    }
    if (state.phase !== 'warmup' && state.phase !== 'ended') return
    const me = state.players?.find((p) => p.id === peer.player.id)
    if (!me || me.ready) return
    peer.client.sendMatchCommand(encodeReady(true))
}
