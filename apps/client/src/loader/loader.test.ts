import { test } from 'node:test'
import assert from 'node:assert/strict'
import { listThemes } from '../themes'
import { loaderHtml } from './plugin'

test('every theme has a glow for the loader', () => {
    const html = loaderHtml()
    for (const { id } of listThemes()) {
        assert.ok(
            html.includes(`[data-theme='${id}']{--ground:#`),
            `${id}: npm run glows:bake -w @game/client`,
        )
    }
})
