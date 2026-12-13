import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { conjugate, analyzePronunciation } from '../../src/engines/index.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

const vocab1 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'vocabulary', 'book1.json'), 'utf8'))
const grammar1 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'grammar', 'book1.json'), 'utf8'))
const phonology = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'phonology.json'), 'utf8'))

const ruleIds = new Set(phonology.map((r) => r.id))
const grammarIds = new Set(grammar1.map((g) => g.id))
const l1Words = vocab1.filter((w) => w.lesson === 1)

test('Book 1 Lesson 1 vocabulary matches vol-01.pdf unit counts (12/19/19/15 = 65)', () => {
  assert.equal(l1Words.length, 65)
  const counts = [1, 2, 3, 4].map((u) => l1Words.filter((w) => w.unit === u).length)
  assert.deepEqual(counts, [12, 19, 19, 15])

  const ids = new Set()
  for (let b = 1; b <= 6; b++) {
    const items = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'vocabulary', `book${b}.json`), 'utf8'))
    assert.ok(items.length > 0, `book${b}.json should be non-empty`)
    for (const item of items) {
      assert.ok(!ids.has(item.id), `duplicate vocab id: ${item.id}`)
      ids.add(item.id)
      if (item.pronunciationOverride) {
        assert.ok(
          !/[\[\]:]/.test(item.pronunciationOverride),
          `invalid bracket/colon in ${item.id}: ${item.pronunciationOverride}`,
        )
      }
    }
  }
})

test('Lesson 1 raw pronunciation bugs are fixed and all cross-links resolve', () => {
  const geureo = l1Words.find((w) => w.ko === '그렇습니까')
  const mueot = l1Words.find((w) => w.ko === '무엇')
  assert.equal(geureo?.pronunciationOverride, '그러씀니까')
  assert.equal(mueot?.pronunciationOverride, '무얻')

  for (const w of l1Words) {
    for (const gid of w.grammarIds || []) {
      assert.ok(grammarIds.has(gid), `missing grammarId ${gid} on ${w.ko}`)
    }
    assert.ok(w.ko.trim() && w.audioKey, `missing text or audio key ${w.id}`)
  }

  assert.equal(grammar1.length, 76)
  assert.equal(grammar1.filter((g) => g.lesson === 1).length, 6)
})

test('Conjugation of 먹다 matches textbook forms, honorific, and phonology', () => {
  const meokda = l1Words.find((w) => w.ko === '먹다')
  assert.ok(meokda)
  const res = Object.fromEntries(conjugate(meokda).map((c) => [c.form, c]))

  assert.equal(res.present.surface, '먹어요')
  assert.equal(res.present.pronunciation.pronounced, '머거요')
  assert.equal(res.past.surface, '먹었어요')
  assert.equal(res.past.pronunciation.pronounced, '머거써요')
  assert.equal(res.future.surface, '먹을 거예요')
  assert.equal(res.future.pronunciation.pronounced, '머글 꺼예요')
  assert.equal(res.progressive.surface, '먹고 있어요')
  assert.equal(res.progressive.pronunciation.pronounced, '먹꼬 이써요')
  assert.equal(res.negative.surface, '먹지 않아요')
  assert.equal(res.negative.pronunciation.pronounced, '먹찌 아나요')
  assert.equal(res.honorific.surface, '드세요')
  assert.equal(res.modifier_present.surface, '먹는')
  assert.equal(res.modifier_present.pronunciation.pronounced, '멍는')
  assert.equal(res.modifier_past.surface, '먹은')
  assert.equal(res.modifier_future.surface, '먹을')
})

test('Lesson 1 Unit 4 verbs & adjective cover ㅂ/ㄷ/ㅡ irregulars, double batchim ㄺ, and regular ㅂ', () => {
  const byKo = (ko) => {
    const w = l1Words.find((x) => x.ko === ko)
    assert.ok(w, `missing ${ko}`)
    return Object.fromEntries(conjugate(w).map((c) => [c.form, c]))
  }

  const deudda = byKo('듣다')
  assert.equal(deudda.present.surface, '들어요')
  assert.equal(deudda.past.surface, '들었어요')
  assert.equal(deudda.future.surface, '들을 거예요')
  assert.equal(deudda.honorific.surface, '들으세요')
  assert.equal(deudda.modifier_present.surface, '듣는')
  assert.equal(deudda.modifier_present.pronunciation.pronounced, '든는')

  const ikda = byKo('읽다')
  assert.equal(ikda.present.surface, '읽어요')
  assert.equal(ikda.present.pronunciation.pronounced, '일거요')
  assert.equal(ikda.progressive.pronunciation.pronounced, '일꼬 이써요')
  assert.equal(ikda.modifier_present.pronunciation.pronounced, '잉는')

  const sseuda = byKo('쓰다')
  assert.equal(sseuda.present.surface, '써요')
  assert.equal(sseuda.past.surface, '썼어요')
  assert.equal(sseuda.future.surface, '쓸 거예요')

  const ipda = byKo('입다')
  assert.equal(ipda.present.surface, '입어요')
  assert.equal(ipda.modifier_present.pronunciation.pronounced, '임는')

  const bangapda = byKo('반갑다')
  assert.equal(bangapda.present.surface, '반가워요')
  assert.equal(bangapda.past.surface, '반가웠어요')
  assert.equal(bangapda.modifier_present.surface, '반가운')
  assert.equal(bangapda.modifier_future.surface, '반가울')

  const jada = byKo('자다')
  assert.equal(jada.honorific.surface, '주무세요')

  const insahada = byKo('인사하다')
  assert.equal(insahada.present.surface, '인사해요')
  assert.equal(insahada.past.surface, '인사했어요')
})

test('Homonym predicates (묻다 ask vs bury) and all 7 irregular families conjugate accurately', () => {
  const mk = (ko, pos, irregularType) => ({
    id: `test-${ko}-${irregularType}`,
    book: 1,
    lesson: 1,
    unit: 1,
    ko,
    zh: 'test',
    pos,
    irregularType,
  })

  const mutdaAsk = Object.fromEntries(conjugate(mk('묻다', 'v', 'ㄷ')).map((c) => [c.form, c.surface]))
  const mutdaBury = Object.fromEntries(conjugate(mk('묻다', 'v', 'regular')).map((c) => [c.form, c.surface]))
  assert.equal(mutdaAsk.present, '물어요')
  assert.equal(mutdaBury.present, '묻어요')

  const dopda = Object.fromEntries(conjugate(mk('돕다', 'v', 'ㅂ')).map((c) => [c.form, c.surface]))
  assert.equal(dopda.present, '도와요')
  assert.equal(dopda.modifier_past, '도운')

  const salda = Object.fromEntries(conjugate(mk('살다', 'v', 'ㄹ')).map((c) => [c.form, c.surface]))
  assert.equal(salda.honorific, '사세요')
  assert.equal(salda.modifier_present, '사는')
  assert.equal(salda.modifier_past, '산')
  assert.equal(salda.future, '살 거예요')

  const moreuda = Object.fromEntries(conjugate(mk('모르다', 'v', '르')).map((c) => [c.form, c.surface]))
  assert.equal(moreuda.present, '몰라요')
  assert.equal(moreuda.past, '몰랐어요')

  const bappeuda = Object.fromEntries(conjugate(mk('바쁘다', 'adj', 'ㅡ')).map((c) => [c.form, c.surface]))
  assert.equal(bappeuda.present, '바빠요')

  const ppalgata = Object.fromEntries(conjugate(mk('빨갛다', 'adj', 'ㅎ')).map((c) => [c.form, c.surface]))
  assert.equal(ppalgata.present, '빨개요')
  assert.equal(ppalgata.modifier_present, '빨간')

  const natda = Object.fromEntries(conjugate(mk('낫다', 'v', 'ㅅ')).map((c) => [c.form, c.surface]))
  assert.equal(natda.present, '나아요')
  assert.equal(natda.modifier_past, '나은')

  // Noun returns empty array safely
  assert.deepEqual(conjugate(l1Words.find((w) => w.ko === '학교')), [])
})

test('Pronunciation engine handles rules, overrides, unknown inputs, and every step ruleId exists in phonology.json', () => {
  const cases = [
    ['안녕하십니까', '안녕하심니까', 'verified'],
    ['그렇습니까', '그러씀니까', 'verified'],
    ['왔습니다', '왇씀니다', 'verified'],
    ['학교', '학꾜', 'verified'],
    ['학생', '학쌩', 'verified'],
    ['독일', '도길', 'verified'],
    ['국적', '국쩍', 'verified'],
    ['직업', '지겁', 'verified'],
    ['은행원', '은행원', 'verified'],
    ['무엇', '무얻', 'verified'],
    ['처음 뵙겠습니다.', '처음 뵙껟씀니다', 'verified'],
    ['같이', '가치', 'verified'],
    ['국물', '궁물', 'verified'],
    ['좋다', '조타', 'verified'],
    ['설날', '설랄', 'verified'],
    ['연락', '열락', 'verified'],
    ['나뭇잎', '나문닙', 'verified'],
    ['국밥', '국빱', 'inferred'],
    ['학년', '항년', 'inferred'],
  ]

  for (const [surface, expected, status] of cases) {
    const res = analyzePronunciation(surface)
    assert.equal(res.pronounced, expected, `pronunciation mismatch for ${surface}`)
    assert.equal(res.status, status, `status mismatch for ${surface}`)
    assert.ok(!/[\[\]]/.test(res.pronounced), `brackets found in ${res.pronounced}`)
    for (const s of res.steps) {
      assert.ok(ruleIds.has(s.ruleId), `unknown ruleId ${s.ruleId} emitted for ${surface}`)
    }
  }

  // Override strips brackets and marks verified
  const ov = analyzePronunciation('학교', '[학꾜]')
  assert.equal(ov.pronounced, '학꾜')
  assert.equal(ov.isOverride, true)
  assert.equal(ov.status, 'verified')

  // Non-Hangul returns unknown safely
  const unk = analyzePronunciation('123 ABC')
  assert.equal(unk.status, 'unknown')

  // Every Lesson 1 word and conjugation step maps to an existing phonology rule
  for (const w of l1Words) {
    const pr = analyzePronunciation(w.ko, w.pronunciationOverride)
    for (const s of pr.steps) {
      assert.ok(ruleIds.has(s.ruleId), `unknown ruleId ${s.ruleId} on vocab ${w.ko}`)
    }
    for (const c of conjugate(w)) {
      for (const s of c.pronunciation.steps) {
        assert.ok(ruleIds.has(s.ruleId), `unknown ruleId ${s.ruleId} on conj ${w.ko} -> ${c.surface}`)
      }
      assert.ok(grammarIds.has(c.grammarId), `unknown grammarId ${c.grammarId} on conj ${w.ko}`)
    }
  }
})

test('Lesson 1 only uses dictionary forms for inflection', () => {
  const words = l1Words.filter((w) => conjugate(w).length)
  assert.equal(words.length, 12)
  assert.deepEqual(conjugate(l1Words.find((w) => w.ko === '왔습니다')), [])
  assert.equal(conjugate(l1Words.find((w) => w.ko === '오다'))[1].surface, '왔어요')
})

test('Grammar spans all forty units, including lesson boundaries', () => {
  assert.equal(new Set(grammar1.map((g) => g.lesson + '-' + g.unit)).size, 40)
  for (const [n, l, u] of [
    [17, 3, 4],
    [18, 4, 1],
    [60, 8, 4],
    [61, 9, 1],
    [76, 10, 4],
  ]) {
    const entry = grammar1[n - 1]
    assert.deepEqual([entry.lesson, entry.unit], [l, u])
  }
})
