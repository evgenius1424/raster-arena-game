const API = 'https://api.vercel.com'
const PROJECT = { slug: 'learnbefore', projectId: 'raster-arena' }
const KEEP_MS = 6 * 60 * 60_000
const PAGE_SIZE = 100

interface Deployment {
    uid: string
    url: string
    target?: string | null
    readySubstate?: string
}

const { VERCEL_TOKEN, CLOSED_BRANCH } = process.env

if (!VERCEL_TOKEN) {
    console.log('Nothing removed: the VERCEL_TOKEN secret is missing')
} else {
    const deployments = CLOSED_BRANCH
        ? await list({ branch: CLOSED_BRANCH })
        : await list({ until: String(Date.now() - KEEP_MS) })
    const previews = deployments.filter(isPreview)
    console.log(`${previews.length} of ${deployments.length} deployments are previews to remove`)
    for (const preview of previews) {
        if (!(await remove(preview))) break
    }
}

async function list(filter: Record<string, string>) {
    const found: Deployment[] = []
    let page = filter
    for (;;) {
        const query = new URLSearchParams({ ...PROJECT, limit: String(PAGE_SIZE), ...page })
        const response = await request(`/v7/deployments?${query}`)
        if (!response.ok) throw await failure(response)
        const { deployments, pagination } = await response.json()
        found.push(...deployments)
        if (!pagination.next) return found
        page = { ...filter, until: String(pagination.next) }
    }
}

function isPreview({ target, readySubstate }: Deployment) {
    return target === null && (!readySubstate || readySubstate === 'STAGED')
}

async function remove({ uid, url }: Deployment) {
    const query = new URLSearchParams({ slug: PROJECT.slug })
    const response = await request(`/v13/deployments/${uid}?${query}`, 'DELETE')
    if (response.status === 429) {
        console.log('Vercel asked to slow down, the next run removes the rest')
        return false
    }
    if (!response.ok && response.status !== 404 && response.status !== 410)
        throw await failure(response)
    console.log(`Removed ${url}`)
    return true
}

function request(path: string, method = 'GET') {
    return fetch(API + path, { method, headers: { Authorization: `Bearer ${VERCEL_TOKEN}` } })
}

async function failure(response: Response) {
    return new Error(`Vercel answered ${response.status}: ${await response.text()}`)
}
