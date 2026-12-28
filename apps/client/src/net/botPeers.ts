import { NetworkClient, type ConnectOptions } from './client'
import { encodeReady, type SimEvent } from './protocol'
import { Player } from '../game/player'
import type { MatchSnapshot } from '../game/match'
import { readEvents, type EventReader } from '../game/simRows'
import { Bot } from '../bot/bot'
import { botName } from '../bot/levels'
import type { Replica } from './replica'

const BOT_TAG = ' (bot)'
export const MAX_ONLINE_BOTS = 6

interface BotPeer {
    player: Player
    bot: Bot
    client: NetworkClient
    nameIndex: number
    players: Player[]
    resets: number
    think(): void
    hear: EventReader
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
        const nameIndex = added++
        const peer: BotPeer = {
            player,
            bot,
            client,
            nameIndex,
            players: [player],
            resets: -1,
            think: () => think(peer),
            hear: (event) => hear(peer, event),
        }
        client.setHandlers({
            onMatch: (json) => voteReady(peer, json),
            onClose: () => remove(peer),
            onTick: (replica) => followTick(peer, replica),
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

    function step(ticks: number) {
        for (const peer of peers) {
            if (peer.client.isActive()) peer.client.step(ticks, peer.think)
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

function think({ bot, client, players }: BotPeer) {
    const others = client.getRemotePlayers()
    players.length = others.length + 1
    for (let i = 0; i < others.length; i++) players[i + 1] = others[i]
    bot.update(players)
}

function followTick(peer: BotPeer, replica: Replica) {
    if (replica.resets() !== peer.resets) {
        peer.resets = replica.resets()
        peer.bot.reset()
    }
    readEvents(replica.rows, peer.hear)
}

function hear({ bot, player, players }: BotPeer, event: SimEvent) {
    if (event.type !== 'damage' || event.target_id === event.attacker_id) return
    if (event.attacker_id === player.id) return bot.onHit()
    if (event.target_id !== player.id) return
    for (let i = 1; i < players.length; i++) {
        if (players[i].id === event.attacker_id) return bot.onDamaged(players[i])
    }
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
