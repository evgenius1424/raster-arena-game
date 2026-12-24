import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { withScriptPolicy } from './plugin'

test('every page allows its own inline scripts and no others', () => {
    for (const page of ['index', 'guide', 'lab']) {
        const url = new URL(`../../${page}.html`, import.meta.url)
        const html = readFileSync(url, 'utf8').replace('</head>', '<script>go()</script></head>')
        const policy = withScriptPolicy(html).match(/Security-Policy" content="([^"]+)"/)?.[1]
        assert.ok(policy?.includes("'sha256-5KYv+PUboo5h+0+YAtGRPbwv5d/QxzHslP4YGnUaxRw='"), page)
        assert.ok(!policy?.includes('unsafe-inline'), page)
    }
})
