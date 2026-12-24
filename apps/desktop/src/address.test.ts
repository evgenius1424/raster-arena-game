import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HOME, findLink, gameAddress, webAddress } from './address.ts'

test('app links and invite links open the same match', () => {
    const match = `${HOME}/?join=abc234&via=server`
    assert.equal(gameAddress('raster-arena://?join=abc234&via=server'), match)
    assert.equal(gameAddress('raster-arena://open/?join=abc234&via=server'), match)
    assert.equal(gameAddress(match), match)
})

test('a frag link keeps its clip', () => {
    assert.equal(gameAddress('raster-arena://?theme=noir#f=xyz'), `${HOME}/?theme=noir#f=xyz`)
})

test('other pages never open inside the game window', () => {
    for (const link of [
        `${HOME}/guide`,
        `${HOME}.evil.example/?join=abc234`,
        'https://example.com/',
        'file:///etc/passwd',
        'javascript:alert(1)',
        'nonsense',
    ]) {
        assert.equal(gameAddress(link), null)
    }
})

test('only secure web pages are handed to the browser', () => {
    assert.equal(webAddress(`${HOME}/guide`), `${HOME}/guide`)
    for (const link of ['http://example.com/', 'file:///etc/passwd', 'smb://host/share']) {
        assert.equal(webAddress(link), null)
    }
})

test('finds the link among launch arguments', () => {
    assert.equal(
        findLink(['app', '--flag', 'raster-arena://?join=abc234']),
        'raster-arena://?join=abc234',
    )
    assert.equal(findLink(['app', '--flag']), null)
})
