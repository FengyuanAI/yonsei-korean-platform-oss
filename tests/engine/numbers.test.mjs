import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  toSinoKorean,
  toNativeKorean,
  formatKoreanMonth,
  formatKoreanTime,
  analyzeNumber,
  buildNumberQuizItem,
  checkNumberAnswer,
  conjugate,
} from '../../src/engines/index.ts'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

const vocab1 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'vocabulary', 'book1.json'), 'utf8'))
const lessons1 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'lessons', 'book1.json'), 'utf8'))
const numbersData = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'numbers.json'), 'utf8'))

test('toSinoKorean covers 0..99999 without redundant 일 before 십/백/천/만', () => {
  assert.equal(toSinoKorean(0).text, '영')
  assert.equal(toSinoKorean(1).text, '일')
  assert.equal(toSinoKorean(10).text, '십')
  assert.equal(toSinoKorean(11).text, '십일')
  assert.equal(toSinoKorean(25).text, '이십오')
  assert.equal(toSinoKorean(99).text, '구십구')
  assert.equal(toSinoKorean(100).text, '백')
  assert.equal(toSinoKorean(125).text, '백이십오')
  assert.equal(toSinoKorean(1500).text, '천오백')
  assert.equal(toSinoKorean(10000).text, '만')
  assert.equal(toSinoKorean(23456).text, '이만 삼천사백오십육')
})

test('toNativeKorean covers 1..99 and determiner contractions including 20 vs 21 trap', () => {
  assert.equal(toNativeKorean(0), null)
  assert.equal(toNativeKorean(100), null)

  assert.equal(toNativeKorean(1)?.text, '하나')
  assert.equal(toNativeKorean(1)?.determiner, '한')
  assert.equal(toNativeKorean(2)?.determiner, '두')
  assert.equal(toNativeKorean(3)?.determiner, '세')
  assert.equal(toNativeKorean(4)?.determiner, '네')
  assert.equal(toNativeKorean(5)?.determiner, '다섯')
  assert.equal(toNativeKorean(20)?.text, '스물')
  assert.equal(toNativeKorean(20)?.determiner, '스무')
  assert.equal(toNativeKorean(20)?.changed, true)

  // Critical Korean learner trap: 21 is 스물한, NOT 스무한
  assert.equal(toNativeKorean(21)?.text, '스물하나')
  assert.equal(toNativeKorean(21)?.determiner, '스물한')
  assert.equal(toNativeKorean(25)?.text, '스물다섯')
  assert.equal(toNativeKorean(25)?.determiner, '스물다섯')
  assert.equal(toNativeKorean(25)?.changed, false)
  assert.equal(toNativeKorean(99)?.text, '아흔아홉')
})

test('formatKoreanMonth and formatKoreanTime handle special forms accurately', () => {
  assert.equal(formatKoreanMonth(1).expression, '일월')
  assert.equal(formatKoreanMonth(6).expression, '유월')
  assert.equal(formatKoreanMonth(10).expression, '시월')
  assert.equal(formatKoreanMonth(12).expression, '십이월')

  const t1 = formatKoreanTime(3, 20)
  assert.equal(t1.expression, '세 시 이십 분')
  assert.equal(checkNumberAnswer('세시이십분', t1.expression, t1.alternatives), true)

  const t2 = formatKoreanTime(7, 30)
  assert.equal(t2.expression, '일곱 시 삼십 분')
  assert.equal(checkNumberAnswer('일곱 시 반', t2.expression, t2.alternatives), true)

  const t3 = formatKoreanTime(12, 0)
  assert.equal(t3.expression, '열두 시')
})

test('analyzeNumber, buildNumberQuizItem, and data/numbers.json are consistent', () => {
  const b21 = analyzeNumber(21)
  assert.equal(b21.sino, '이십일')
  assert.equal(b21.native, '스물하나')
  assert.equal(b21.nativeDeterminer, '스물한')
  assert.equal(b21.determinerChanged, true)
  assert.ok(b21.examples.some((e) => e.expression === '스물한 개'))
  assert.ok(b21.examples.some((e) => e.expression === '이십일 분'))

  for (const mode of ['sino', 'native', 'determiner', 'time', 'mixed']) {
    const q = buildNumberQuizItem(mode, 21)
    assert.ok(q.options.includes(q.answer), `options must contain answer for mode=${mode}`)
    assert.equal(new Set(q.options).size, q.options.length, `options must be unique for mode=${mode}`)
    assert.equal(checkNumberAnswer(q.answer, q.answer, q.alternatives), true)
  }

  assert.equal(numbersData.basics1to10.length, 10)
  assert.equal(numbersData.tens10to90.length, 9)
  assert.ok(numbersData.counters.native.length >= 8)
  assert.ok(numbersData.counters.sino.length >= 6)
})

test('Book 1 expanded 10-lesson vocabulary and lesson metadata align cleanly', () => {
  assert.equal(lessons1.length, 10)
  const totalFromMeta = lessons1.reduce((sum, l) => sum + l.wordCount, 0)
  assert.equal(vocab1.length, totalFromMeta)
  assert.equal(vocab1.length, 1064)

  // Every lesson 1..10 has 4 units and non-empty words
  for (const l of lessons1) {
    assert.equal(l.units.length, 4)
    const lw = vocab1.filter((w) => w.lesson === l.lesson)
    assert.equal(lw.length, l.wordCount)
    assert.ok(l.titleZh && l.titleKo)
  }

  // Spot-check conjugation on Lesson 3-7 irregular verbs across expanded Book 1
  const findWord = (lesson, ko) => vocab1.find((w) => w.lesson === lesson && w.ko === ko)
  const chupda = findWord(3, '춥다')
  assert.ok(chupda)
  assert.equal(conjugate(chupda)[0].surface, '추워요')

  const salda = findWord(3, '살다')
  assert.ok(salda)
  assert.equal(conjugate(salda).find((c) => c.form === 'honorific')?.surface, '사세요')

  const mutda = findWord(7, '묻다')
  assert.ok(mutda)
  assert.equal(conjugate(mutda)[0].surface, '물어요')

  const dareuda = findWord(6, '다르다')
  assert.ok(dareuda)
  assert.equal(conjugate(dareuda)[0].surface, '달라요')

  const museopda = findWord(10, '무섭다')
  assert.ok(museopda)
  assert.equal(conjugate(museopda)[0].surface, '무서워요')

  const gwiyeopda = findWord(10, '귀엽다')
  assert.ok(gwiyeopda)
  assert.equal(conjugate(gwiyeopda)[0].surface, '귀여워요')

  const tteodeulda = findWord(7, '떠들다')
  assert.ok(tteodeulda)
  assert.equal(conjugate(tteodeulda).find((c) => c.form === 'honorific')?.surface, '떠드세요')
})
