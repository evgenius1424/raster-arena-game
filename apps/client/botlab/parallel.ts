import { fork } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'

export const isWorker = !!process.send

export async function inParallel<Job, Result>(script: string, jobs: Job[]): Promise<Result[]> {
    const results: Result[] = []
    const queue = [...jobs.entries()]
    const runQueue = async () => {
        for (let next = queue.shift(); next; next = queue.shift()) {
            results[next[0]] = await runJob<Result>(script, next[1])
        }
    }
    await Promise.all(Array.from({ length: availableParallelism() }, runQueue))
    return results
}

export async function answerJob<Job>(work: (job: Job) => unknown) {
    const job = await new Promise<Job>((resolve) => process.once('message', resolve))
    process.send!(work(job), () => process.disconnect())
}

function runJob<Result>(script: string, job: unknown) {
    return new Promise<Result>((resolve, reject) => {
        const child = fork(fileURLToPath(script), process.argv.slice(2), {
            serialization: 'advanced',
        })
        child.once('message', resolve)
        child.once('exit', (code) => reject(new Error(`A bot tool worker stopped with ${code}`)))
        child.send(job as object)
    })
}
