import { test } from 'node:test'
import assert from 'node:assert/strict'
import { listThemes } from '../themes'
import { loaderHtml } from './plugin'

test('every theme has a loader scene', () => {
    const html = loaderHtml()
    for (const { id } of listThemes()) {
        const scene = html.split(`data-loader="${id}"`)[1]?.split('</template>')[0]
        assert.match(scene ?? '', /data-ground="#[0-9a-f]{6}"/, id)
    }
})
