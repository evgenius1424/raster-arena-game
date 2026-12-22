import { controlRemote, onLabKey, syncRemote } from './time'

type BenchWindow = Window & { __bench?: { speed: number; paused: boolean; steps: number } }

const READY_POLL_MS = 100

export const SCENES = [
    ['', 'none'],
    ['empty', 'Empty arena'],
    ['impacts', 'Impacts · all weapons'],
    ['splash', 'Explosion · splash radius'],
    ['trails', 'Projectile trails'],
    ['dust', 'Start, stop and land'],
    ['shotgun', 'Shotgun beside wall'],
    ['machine', 'Machine gun burst'],
    ['plasma', 'Plasma corridor'],
    ['rocket', 'Rocket flight'],
    ['ceiling', 'Blast under ceiling'],
    ['wall', 'Blast beside thin wall'],
    ['shadows', 'Contact shadows'],
    ['death', 'Ragdoll · death'],
    ['reactions', 'Hit and fall'],
    ['idle', 'Idle breathing'],
    ['walk', 'Walk'],
    ['run', 'Run and fire'],
    ['backpedal', 'Backpedal'],
    ['reverse', 'Abrupt reversal'],
    ['jump', 'Jump and land'],
    ['crouch', 'Crouch walk'],
    ['switch', 'Weapon switch'],
    ['recoil', 'Recoil · all weapons'],
    ['moving', '8 moving'],
    ['firing', '8 firing'],
    ['projectiles', 'Projectile-heavy'],
    ['explosions', 'Explosions'],
    ['combat', 'Bot combat'],
    ['churn', 'Map changes'],
]

export function sceneFrame(state: { scene: string; seed: string; theme: string; map: string }) {
    const query = new URLSearchParams({
        bench: state.scene,
        view: '1',
        seed: state.seed || '1',
        theme: state.theme,
        mapfile: state.map,
    })
    const params = new URLSearchParams(location.search)
    for (const key of ['radius', 'fx', 'look', 'weapon', 'direction', 'pose'])
        if (params.has(key)) query.set(key, params.get(key) ?? '')
    const frame = document.createElement('iframe')
    frame.className = 'scene'
    frame.title = `Scene ${state.scene}`
    frame.src = `/?${query}`
    const bench = () => (frame.contentWindow as BenchWindow | null)?.__bench
    controlRemote(bench)
    frame.onload = () => {
        frame.contentWindow?.addEventListener('keydown', onLabKey)
        const timer = setInterval(() => {
            if (frame.isConnected && !bench()) return
            clearInterval(timer)
            syncRemote()
        }, READY_POLL_MS)
    }
    return frame
}
