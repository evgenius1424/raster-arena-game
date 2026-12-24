import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'

type Preferences = { fullscreen: boolean }

export function readPreferences(): Preferences {
    try {
        return { fullscreen: JSON.parse(fs.readFileSync(file(), 'utf8')).fullscreen !== false }
    } catch {
        return { fullscreen: true }
    }
}

export function savePreferences(preferences: Preferences) {
    try {
        fs.writeFileSync(file(), JSON.stringify(preferences))
    } catch (error) {
        console.error(error)
    }
}

function file() {
    return path.join(app.getPath('userData'), 'preferences.json')
}
