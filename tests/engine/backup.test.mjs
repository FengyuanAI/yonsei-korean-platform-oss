import test from 'node:test'
import assert from 'node:assert/strict'
import { repair } from '../../src/backup.ts'

const ids = new Set(['y1-l01-u01-01', 'y1-l01-u01-02'])
const keys = new Set(['card:y1-l01-u01-01', 'card:y1-l01-u01-02'])
const record = (attempts = 1) => ({
  attempts,
  correct: attempts,
  streak: attempts,
  updated: 1,
  due: 2,
})
const base = () => ({
  version: 1,
  current: 'y1-l01-u01-01',
  stars: [],
  results: {},
  slow: false,
  hide: false,
})

test('keeps valid progress when a vocabulary id disappears', () => {
  const input = {
    ...base(),
    current: 'removed-word',
    stars: ['removed-word', 'y1-l01-u01-02'],
    results: {
      'card:removed-word': record(),
      'card:y1-l01-u01-01': record(3),
    },
    days: { '2026-12-13': { attempts: 3, correct: 2, newWords: 1, reviews: 1 } },
  }
  const { state, dropped } = repair(input, ids, keys, () => false)

  assert.equal(state.current, 'y1-l01-u01-01')
  assert.deepEqual(state.stars, ['y1-l01-u01-02'])
  assert.deepEqual(Object.keys(state.results), ['card:y1-l01-u01-01'])
  assert.equal(state.days['2026-12-13'].correct, 2)
  assert.ok(dropped >= 3)
})

test('drops malformed records but keeps the rest', () => {
  const input = {
    ...base(),
    results: {
      'card:y1-l01-u01-01': record(2),
      'card:y1-l01-u01-02': { ...record(1), correct: 2 },
    },
    positions: { 1: 'y1-l01-u01-01', 101: 'missing' },
    lastLesson: { 1: 2, 7: 2 },
    goal: 0,
  }
  const { state, dropped } = repair(input, ids, keys, () => false)

  assert.deepEqual(Object.keys(state.results), ['card:y1-l01-u01-01'])
  assert.deepEqual(state.positions, { 1: 'y1-l01-u01-01' })
  assert.deepEqual(state.lastLesson, { 1: 2 })
  assert.equal(state.goal, undefined)
  assert.ok(dropped >= 3)
})

test('accepts a current lab key and keeps its record', () => {
  const input = {
    ...base(),
    results: {
      'lab:sounds:1': record(),
    },
  }
  const { state } = repair(input, ids, keys, (key) => key.startsWith('lab:'))
  assert.deepEqual(Object.keys(state.results), ['lab:sounds:1'])
})

test('still rejects structurally broken backups', () => {
  assert.throws(() => repair({ ...base(), version: 2 }, ids, keys, () => false))
  assert.throws(() => repair({ ...base(), results: [] }, ids, keys, () => false))
  assert.throws(() => repair({ ...base(), slow: 'no' }, ids, keys, () => false))
})
