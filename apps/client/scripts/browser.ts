import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const CLOUD_CHROMIUM = '/opt/pw-browsers/chromium'

export { chromium }

export function installedBrowser(channel?: string) {
    if (channel) return { channel }
    if (existsSync(chromium.executablePath())) return {}
    return existsSync(CLOUD_CHROMIUM) ? { executablePath: CLOUD_CHROMIUM } : { channel: 'chrome' }
}
