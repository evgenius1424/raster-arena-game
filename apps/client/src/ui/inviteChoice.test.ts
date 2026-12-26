import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gameAddress } from '../../../desktop/src/address'
import { SITE } from '../core/site'
import { inviteLink } from '../net/p2p/room'

Object.assign(globalThis, { matchMedia: () => ({ matches: false }), window: globalThis })
const { appLink } = await import('./inviteChoice')

test('an invite opened in the app leads to the same room', () => {
    for (const via of ['server', 'p2p'] as const) {
        const invite = inviteLink('abc234', via, SITE)
        assert.equal(gameAddress(appLink(new URL(invite).search)), invite)
    }
})
