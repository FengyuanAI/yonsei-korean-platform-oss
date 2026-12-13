import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

const sounds = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'sounds.json'), 'utf8'))
const listening = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'listening.json'), 'utf8'))
const sentences = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'sentences.json'), 'utf8'))
function checkSpeech(text) {
  return typeof text === 'string' && text.trim().length > 0 && /[가-힣]/u.test(text)
}
test('all listening items are keyed by lesson, three original scenes per lesson', () => {
  for (let lesson = 1; lesson <= 10; lesson++) {
    const tracks = listening.filter((t) => t.lesson === lesson)
    assert.equal(tracks.length, 3)
    assert(tracks.every((t) => t.id.startsWith('open-') && t.lines.every((l) => l.zh && l.speaker)))
  }
})

test('data/sounds.json has 40 letters, 7 codas, zero homophone distractors, and valid speech text', () => {
  const letters = [
    ...sounds.alphabet40.consonants,
    ...sounds.alphabet40.tenseConsonants,
    ...sounds.alphabet40.vowels,
    ...sounds.alphabet40.compoundVowels,
  ]
  assert.equal(letters.length, 40)
  for (const l of letters) {
    assert.ok(checkSpeech(l.sample), `missing alphabet sample audio: ${l.sample}`)
  }

  assert.equal(sounds.sevenCodas.length, 7)
  for (const c of sounds.sevenCodas) {
    for (const ex of c.examples) {
      assert.ok(checkSpeech(ex.surface), `missing coda example audio: ${ex.surface}`)
    }
  }

  const quizIds = new Set()
  assert.equal(sounds.quizzes.length, 30)
  for (const q of sounds.quizzes) {
    assert.ok(!quizIds.has(q.id), `duplicate sound quiz id: ${q.id}`)
    quizIds.add(q.id)
    assert.ok(checkSpeech(q.audioText), `missing quiz prompt: ${q.audioText}`)
    assert.ok(
      q.options.some((o) => o.ko === q.answer),
      `answer not in options for ${q.id}`,
    )
    // Strict anti-homophone rule: every option in a listening question must sound distinct
    const prons = new Set(q.options.map((o) => o.pronounced))
    assert.equal(prons.size, q.options.length, `homophone distractor found in ${q.id}`)
    for (const o of q.options) {
      assert.ok(checkSpeech(o.ko), `missing option audio: ${o.ko}`)
    }
  }
})

test('data/listening.json contains all 30 Book 1 tracks with valid speech text', () => {
  assert.equal(listening.length, 30)
  const ids = new Set()
  const lessons = new Set()
  for (const t of listening) {
    assert.ok(!ids.has(t.id), `duplicate track id: ${t.id}`)
    ids.add(t.id)
    lessons.add(t.lesson)
    assert.ok(t.lines.length >= 2)
    assert.ok(t.question && t.answer)
    for (const ln of t.lines) {
      assert.ok(checkSpeech(ln.ko), `missing dialogue line audio: ${ln.ko}`)
    }
  }
  assert.equal(lessons.size, 10, 'listening tracks should span all 10 lessons of Book 1')
})

test('data/sentences.json covers Books 1-6 scrambles and confusable grammar drills with valid speech text', () => {
  assert.equal(sentences.scrambles.length, 30)
  const sBooks = new Set()
  const sIds = new Set()
  for (const s of sentences.scrambles) {
    assert.ok(!sIds.has(s.id), `duplicate scramble id: ${s.id}`)
    sIds.add(s.id)
    sBooks.add(s.book)
    assert.equal(s.chunks.join(' '), s.ko, `chunks mismatch on ${s.id}`)
    assert.ok(checkSpeech(s.ko), `missing scramble audio: ${s.ko}`)
  }
  assert.deepEqual([...sBooks].sort(), [1, 2, 3, 4, 5, 6])

  assert.ok(sentences.confusables.length >= 10)
  const cBooks = new Set()
  const qIds = new Set()
  for (const g of sentences.confusables) {
    cBooks.add(g.book)
    assert.equal(g.pair.length, 2)
    for (const p of g.pair) {
      assert.ok(checkSpeech(p.exampleKo), `missing pair example audio: ${p.exampleKo}`)
    }
    for (const q of g.questions) {
      assert.ok(!qIds.has(q.id), `duplicate confusable question id: ${q.id}`)
      qIds.add(q.id)
      assert.ok(q.options.includes(q.answer), `answer not in options on ${q.id}`)
      assert.ok(checkSpeech(q.completeKo), `missing confusable completeKo audio: ${q.completeKo}`)
    }
  }
  assert.deepEqual([...cBooks].sort(), [1, 2, 3, 4, 5, 6])
})
