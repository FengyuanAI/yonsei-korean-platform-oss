import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { rootsOf } from '../../src/roots.ts'

test('word cards match the deferred family index in all six books', () => {
  const byId = new Map()
  for (const f of JSON.parse(fs.readFileSync('data/families.json'))) {
    for (const id of f.ids) {
      if (!byId.has(id)) byId.set(id, [])
      byId.get(id).push(f.ch)
    }
  }
  for (let book = 1; book <= 6; book++) {
    for (const word of JSON.parse(fs.readFileSync('data/vocabulary/book' + book + '.json'))) {
      const expected = (byId.get(word.id) || []).sort((a, b) => word.hanja.indexOf(a) - word.hanja.indexOf(b))
      assert.deepEqual(
        rootsOf(word).map((f) => f.ch),
        expected,
        word.id,
      )
    }
  }
})
