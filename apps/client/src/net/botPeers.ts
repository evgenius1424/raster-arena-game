import { NetworkClient, type ConnectOptions } from './client'
import { encodeReady } from './protocol'
import { readEvents } from '../game/simRows'
import { Player } from '../game/player'
import type { MatchSnapshot } from '../game/match'
import { Bot } from '../bot/bot'
import { botName } from '../bot/levels'
import { MAX_BOTS } from '../bot/params'

const BOT_TAG = ' (bot)'
export const MAX_ONLINE_BOTS = MAX_BOTS

interface BotPeer {
    player: Player
    bot: Bot
    client: NetworkClient
    nameIndex: number
    resets: number
    beforeTick(): void
}

interface BotPeerOptions {
    openLink(): Promise<Omit<ConnectOptions, 'username'>>
    level(): string
}

export function isBotName(name: string) {
    return name.endsWith(BOT_TAG)
}

export function createBotPeers({ openLink, level }: BotPeerOptions) {
    const peers: BotPeer[] = []
    let added = 0

    async function add() {
        const player = new Player()
        const bot = new Bot({ level: level(), player })
        const client = new NetworkClient(player)
        const players = [player]
        const beforeTick = () => {
            const others = client.getRemotePlayers()
            players.length = others.length + 1
            for (let i = 0; i < others.length; i++) players[i + 1] = others[i]
            bot.update(players)
        }
        const nameIndex = added++
        const peer: BotPeer = {
            player,
            bot,
            client,
            nameIndex,
            resets: -1,
            beforeTick,
        }
        client.setHandlers({
            onMatch: (json) => voteReady(peer, json),
            onClose: () => remove(peer),
            onTick: (replica) => {
                if (peer.resets !== replica.resets()) {
                    peer.resets = replica.resets()
                    bot.reset()
                }
                readEvents(replica.rows, (event) => {
                    if (event.type !== 'damage' || event.target_id !== player.id) return
                    const attacker = client
                        .getRemotePlayers()
                        .find((other) => other.id === event.attacker_id)
                    if (attacker) bot.onDamaged(attacker)
                })
            },
        })
        peers.push(peer)
        try {
            const options = await openLink()
            if (!peers.includes(peer)) options.link?.control.close()
            else await client.connect({ username: peerName(peer), ...options })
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
        for (const peer of peers) {
            if (!peer.client.isActive()) continue
            stepPeer(peer, timestamp, ticks)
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

function stepPeer(peer: BotPeer, timestamp: number, ticks: number) {
    peer.client.step(ticks, timestamp, peer.beforeTick)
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
