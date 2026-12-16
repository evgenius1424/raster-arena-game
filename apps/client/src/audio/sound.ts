import { activeTheme } from '../themes/active'
import type { SoundId } from '../themes/types'
import { SAMPLE_RATE, renderPreset } from './synth'

const VOLUME_KEY = 'volume'
const DEFAULT_VOLUME = 0.7
const DEFAULT_LIMIT = 4

const state = {
    ctx: null as AudioContext | null,
    master: null as GainNode | null,
    samples: new Map<SoundId, Float32Array>(),
    buffers: new Map<SoundId, AudioBuffer>(),
    playing: new Map<SoundId, AudioBufferSourceNode[]>(),
    volume: readVolume(),
}

export const Sound = {
    unlock,
    play,
    getVolume: () => state.volume,
    setVolume,
    machinegun: () => play('machine'),
    shotgun: () => play('shotgun'),
    grenade: () => play('grenade'),
    rocket: () => play('rocket'),
    railgun: () => play('rail'),
    plasma: () => play('plasma'),
    shaft: () => play('shaft'),
    bfg: () => play('bfg'),
    rocketExplode: () => play('explodeRocket'),
    grenadeExplode: () => play('explodeGrenade'),
    plasmaHit: () => play('explodePlasma'),
    hit: () => play('hit'),
    noAmmo: () => play('noAmmo'),
    respawn: () => play('respawn'),
    matchStart: () => play('matchStart'),
    gameEnd: () => play('matchEnd'),
    wpPickup: () => play('pickupWeapon'),
    ammoPickup: () => play('pickupWeapon'),
    armor: () => play('pickupArmor'),
    shard: () => play('pickupShard'),
    quad: () => play('pickupPower'),
    jump: () => play('jump'),
    death: () => play('death'),
    pain: (_model: unknown, damage: number) => {
        if (damage >= 10) play('pain', { rate: damage >= 60 ? 0.8 : damage >= 30 ? 0.92 : 1.05 })
    },
    health: (amount: number) =>
        amount >= 100
            ? play('pickupMega')
            : play('pickupHealth', { rate: amount >= 50 ? 0.85 : amount >= 25 ? 1 : 1.25 }),
    gauntlet: (kind: string) => play(kind === 'active' ? 'melee' : 'meleeHit'),
}

listenForGesture()
prerender()

function unlock() {
    if (!state.ctx) {
        const ctx = new AudioContext({ sampleRate: SAMPLE_RATE, latencyHint: 'interactive' })
        const comp = ctx.createDynamicsCompressor()
        comp.threshold.value = -14
        comp.knee.value = 8
        comp.ratio.value = 4
        comp.attack.value = 0.003
        comp.release.value = 0.12
        const master = ctx.createGain()
        master.gain.value = state.volume
        master.connect(comp).connect(ctx.destination)
        state.ctx = ctx
        state.master = master
    }
    if (state.ctx.state === 'suspended') void state.ctx.resume()
}

function play(id: SoundId, opts: { rate?: number; gain?: number } = {}) {
    const { ctx, master } = state
    if (!ctx || !master || ctx.state !== 'running') return
    const buffer = bufferFor(ctx, id)
    const preset = activeTheme.sound[id]
    const vary = preset.vary ?? 0.04
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = (opts.rate ?? 1) * (1 + (Math.random() * 2 - 1) * vary)
    let out: AudioNode = source
    if (opts.gain !== undefined) {
        const g = ctx.createGain()
        g.gain.value = opts.gain
        out = source.connect(g)
    }
    out.connect(master)
    track(id, source, preset.limit ?? DEFAULT_LIMIT)
    source.start()
}

function bufferFor(ctx: AudioContext, id: SoundId) {
    let buffer = state.buffers.get(id)
    if (buffer) return buffer
    const data = samplesFor(id)
    buffer = ctx.createBuffer(1, data.length, SAMPLE_RATE)
    buffer.copyToChannel(data as Float32Array<ArrayBuffer>, 0)
    state.buffers.set(id, buffer)
    return buffer
}

function samplesFor(id: SoundId) {
    let data = state.samples.get(id)
    if (!data) {
        data = renderPreset(activeTheme.sound[id])
        state.samples.set(id, data)
    }
    return data
}

function prerender() {
    const pending = Object.keys(activeTheme.sound) as SoundId[]
    const idle = window.requestIdleCallback ?? ((fn: () => void) => setTimeout(fn, 16))
    const next = () => {
        const id = pending.shift()
        if (!id) return
        samplesFor(id)
        idle(next)
    }
    idle(next)
}

function track(id: SoundId, source: AudioBufferSourceNode, limit: number) {
    const list = state.playing.get(id) ?? []
    while (list.length >= limit) list.shift()?.stop()
    list.push(source)
    state.playing.set(id, list)
    source.onended = () => {
        const i = list.indexOf(source)
        if (i >= 0) list.splice(i, 1)
    }
}

function setVolume(value: number) {
    state.volume = Math.max(0, Math.min(1, Math.round(value * 10) / 10))
    localStorage.setItem(VOLUME_KEY, String(state.volume))
    if (state.master) state.master.gain.value = state.volume
    return state.volume
}

function readVolume() {
    const v = Number.parseFloat(localStorage.getItem(VOLUME_KEY) ?? '')
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : DEFAULT_VOLUME
}

function listenForGesture() {
    const go = () => unlock()
    for (const type of ['pointerdown', 'keydown', 'touchstart'])
        window.addEventListener(type, go, { capture: true, passive: true })
}
