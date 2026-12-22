import { test } from 'node:test'
import assert from 'node:assert/strict'
import { listThemes } from '../themes'
import { loaderHtml } from './plugin'

test('every theme has a glow and its name in the loader', () => {
    const html = loaderHtml()
    for (const { id, name } of listThemes()) {
        assert.ok(html.includes(`"${id}":"${name}"`), `${id}: npm run glows:bake -w @game/client`)
        assert.ok(
            html.includes(`[data-theme='${id}']{--ground:#`),
            `${id}: npm run glows:bake -w @game/client`,
        )
    }
})
