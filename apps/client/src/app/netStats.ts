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
                `Ping ${Math.round(stats.rttMs)}ms  Ahead ${stats.ticksAhead} ticks\n` +
                `Correction ${stats.correction.toFixed(1)}px  ` +
                `Tick ${stats.tick}  Recoveries ${stats.recoveries}`
            lastUpdateAt = now
        }
        Render.setNetDebugOverlay(text, true)
    }

    return { isEnabled: () => enabled, setEnabled, update }
}
