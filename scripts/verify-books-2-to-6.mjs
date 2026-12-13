import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { conjugate, analyzePronunciation } from '../src/engines/index.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')

const EXPECTED_BOOKS = {
  1: { lessons: 10, units: 40, words: 1064 },
  2: { lessons: 10, units: 50, words: 877 },
  3: { lessons: 10, units: 50, words: 605 },
  4: { lessons: 10, units: 40, words: 560 },
  5: { lessons: 10, units: 20, words: 859 },
  6: { lessons: 10, units: 20, words: 480 },
}

const phono = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'phonology.json'), 'utf8'))
const ruleIds = new Set(phono.map((r) => r.id))

const seenIds = new Set()
let totalWords = 0
let totalPredicates = 0

for (let book = 1; book <= 6; book++) {
  const expected = EXPECTED_BOOKS[book]
  const vocab = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'vocabulary', `book${book}.json`), 'utf8'))
  const lessons = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'lessons', `book${book}.json`), 'utf8'))

  assert.equal(lessons.length, expected.lessons, `Book ${book} lesson count`)
  const unitCount = lessons.reduce((s, l) => s + l.units.length, 0)
  assert.equal(unitCount, expected.units, `Book ${book} unit count`)
  assert.equal(vocab.length, expected.words, `Book ${book} word count`)

  for (const l of lessons) {
    assert.equal(l.book, book)
    assert.ok(l.titleZh && l.titleKo, `Book ${book} L${l.lesson} missing title`)
    const lw = vocab.filter((w) => w.lesson === l.lesson)
    assert.equal(lw.length, l.wordCount, `Book ${book} L${l.lesson} count mismatch`)
    for (const u of l.units) {
      const uw = lw.filter((w) => w.unit === u.unit)
      assert.equal(uw.length, u.wordCount, `Book ${book} L${l.lesson} U${u.unit} count mismatch`)
    }
  }

  for (const w of vocab) {
    totalWords++
    assert.ok(!seenIds.has(w.id), `Duplicate cross-book ID: ${w.id}`)
    seenIds.add(w.id)
    assert.equal(w.book, book)
    assert.ok(w.ko && w.zh, `Empty ko/zh on ${w.id}`)
    assert.ok(!/[\[\]]/.test(w.ko), `Bracket in ko on ${w.id}: ${w.ko}`)
    if (w.pronunciationOverride) {
      assert.ok(!/[\[\]:\/]/.test(w.pronunciationOverride), `Dirty pronOverride on ${w.id}: ${w.pronunciationOverride}`)
    }

    const pr = analyzePronunciation(w.ko, w.pronunciationOverride)
    for (const s of pr.steps) {
      assert.ok(ruleIds.has(s.ruleId), `Unknown ruleId ${s.ruleId} on ${w.id}`)
    }

    const conj = conjugate(w)
    if (conj.length) {
      totalPredicates++
      for (const c of conj) {
        assert.ok(c.surface && !/undefined|NaN/.test(c.surface), `Bad conjugation on ${w.id}`)
        for (const s of c.pronunciation.steps) {
          assert.ok(ruleIds.has(s.ruleId), `Unknown conj ruleId ${s.ruleId} on ${w.id}`)
        }
      }
    }
  }
}

// Spot-check Book 2-6 irregular tags
const book2 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'vocabulary', 'book2.json'), 'utf8'))
assert.equal(book2.find((w) => w.ko === '푸르다')?.irregularType, '러')
assert.equal(book2.find((w) => w.ko === '굽다')?.irregularType, 'ㅂ')
assert.equal(book2.find((w) => w.ko === '하얗다')?.irregularType, 'ㅎ')
assert.equal(book2.find((w) => w.ko === '고르다')?.irregularType, '르')
assert.equal(book2.find((w) => w.ko === '갈아입다')?.irregularType, 'regular')

console.log(`PASS all 6 books verified: ${totalWords} unique entries across 60 lessons / 220 units, ${totalPredicates} conjugatable predicates, 0 errors`)
