import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { guideThemes, MAPS, MODES } from './content'
import { guideHtml, llmsText } from './render'

test('every theme has a note and a picture in the guide', () => {
    for (const { id, note } of guideThemes()) {
        assert.ok(note, id)
        assert.ok(
            existsSync(new URL(`../../public/themes/${id}.jpg`, import.meta.url)),
            `${id}: npm run guide:shoot -w @game/client ${id}`,
        )
    }
})

test('the guide and llms.txt name every theme, mode and map', () => {
    for (const { name } of [...guideThemes(), ...MODES, ...MAPS]) {
        assert.ok(guideHtml().includes(name), name)
        assert.ok(llmsText().includes(name), name)
    }
})
