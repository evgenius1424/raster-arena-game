import { Physics } from '../game/physics'
import type { NetworkClient } from '../net/client'
import { Render } from '../render'

export function createNetStats(network: NetworkClient) {
    let enabled = false
    let lastUpdateAt = 0
    let text = ''

    function setEnabled(value: boolean) {
        enabled = value
        if (!enabled) Render.setNetDebugOverlay('', false)
    }

    function update(now = 0) {
        if (!enabled || !network.isActive()) {
            Render.setNetDebugOverlay('', false)
            return
        }
        if (now - lastUpdateAt >= 100) {
            const stats = network.getNetStats()
            text =
                `RTT ${round(stats.rttMs, 1)}ms  J ${round(stats.jitterMs, 1)}  ` +
                `Off ${round(stats.clockOffsetMs, 1)}\n` +
                `Interp ${round(stats.interpDelayMs, 1)}ms  Buf ${stats.snapshotBufferDepth}  ` +
                `Tick ${stats.latestSnapshotTick}\n` +
                `Render ${round(stats.renderServerTimeMs / Physics.getTickMs(), 1)}t  ` +
                `Ext ${round(stats.extrapolationMs, 1)}ms  U+${round(stats.underrunBoostMs, 1)}  ` +
                `Corr ${round(stats.correctionErrorUnits, 2)}u b${round(stats.correctionBlend, 2)}  ` +
                `Inp ${stats.pendingInputCount}/${stats.unackedInputs} ` +
                `@${round(stats.inputSendHz, 0)}Hz  Stale ${stats.staleSnapshots}\n` +
                `Auto ${stats.autoTune ? stats.tuningProfile : 'off'}`
            lastUpdateAt = now
        }
        Render.setNetDebugOverlay(text, true)
    }

    return { isEnabled: () => enabled, setEnabled, update }
}

function round(value: number, digits = 2) {
    const m = 10 ** digits
    return Math.round(value * m) / m
}
