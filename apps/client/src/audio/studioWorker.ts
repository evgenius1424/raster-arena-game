import { createStudio, type StudioJob, type StudioMessage } from './studio'

const studio = createStudio()
const pending: StudioJob[] = []
let working = false

self.onmessage = ({ data }: MessageEvent<StudioMessage>) => {
    if (data.type === 'recording') return void studio.addRecording(data)
    if (data.type === 'theme') {
        pending.length = 0
        return void studio.setTheme(data)
    }
    if (data.urgent) {
        const queued = pending.findIndex((job) => job.key === data.key)
        if (queued >= 0) pending.splice(queued, 1)
        pending.unshift(data)
    } else pending.push(data)
    if (!working) work()
}

// One job per task, so an urgent job that arrives meanwhile goes first.
function work() {
    const job = pending.shift()
    working = !!job
    if (!job) return
    const take = studio.render(job)
    if (take) {
        const transfer = take.channels.map((channel) => channel.buffer)
        self.postMessage(take, { transfer })
    }
    setTimeout(work)
}
