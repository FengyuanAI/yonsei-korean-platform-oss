import { ref, watch } from 'vue'
import { createEmptyCard, fsrs, Rating } from 'ts-fsrs'
const scheduler = fsrs({ enable_fuzz: false })
export type Day = { attempts: number; correct: number; newWords: number; reviews: number }
export function localDate(time: number) {
  const date = new Date(time)
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
const wordModes = ['card:', 'write:', 'listen:', 'choice:']
export function seen(id: string) {
  return wordModes.some((prefix) => !!state.value.results[prefix + id])
}
import listening from '../data/listening.json'
import sounds from '../data/sounds.json'
import sentences from '../data/sentences.json'

const drillKeys = new Set([
  ...listening.map((t) => 'lab:listening:listen:' + t.id),
  ...sounds.quizzes.map((q) => 'lab:sounds:' + q.id),
  ...Object.values(sounds.alphabet40)
    .flat()
    .map((l) => 'lab:sounds:alphabet:' + l.letter),
  ...sounds.sevenCodas.flatMap((c) => c.examples.map((e) => 'lab:sounds:classify:' + e.surface)),
  ...sentences.scrambles.map((q) => 'lab:sentences:' + q.id),
  ...sentences.confusables.flatMap((g) => g.questions.map((q) => 'lab:sentences:' + q.id)),
])
export function labKey(key: string) {
  return drillKeys.has(key)
}

import { get, set } from 'idb-keyval'
import type { ProgressRecord } from '../shared'
export type State = {
  version: 1
  current: string
  positions?: Record<number, string>
  lastLesson?: Record<number, number>
  goal?: number
  days?: Record<string, Day>
  stars: string[]
  results: Record<string, ProgressRecord>
  slow: boolean
  hide: boolean
}
export const state = ref<State>({ version: 1, current: '', stars: [], results: {}, slow: false, hide: false })
export const storage = ref('正在读取')
const key = 'korean-study-room-open-v1'
export function validate(s: State, ids: Set<string>, keys: Set<string>) {
  const fail = () => {
    throw Error('无法识别此备份，请使用本站导出的 JSON 文件。')
  }
  if (
    !s ||
    s.version !== 1 ||
    !ids.has(s.current) ||
    !Array.isArray(s.stars) ||
    s.stars.some((id) => !ids.has(id)) ||
    !s.results ||
    typeof s.results !== 'object' ||
    Array.isArray(s.results) ||
    typeof s.slow !== 'boolean' ||
    typeof s.hide !== 'boolean'
  )
    fail()
  if (
    s.positions !== undefined &&
    (!s.positions ||
      typeof s.positions !== 'object' ||
      Array.isArray(s.positions) ||
      Object.entries(s.positions).some(
        ([lesson, id]) => !/^(?:[1-9]|10|[2-6](?:0[1-9]|10))$/.test(lesson) || !ids.has(id),
      ))
  )
    fail()
  if (
    s.lastLesson !== undefined &&
    (!s.lastLesson ||
      typeof s.lastLesson !== 'object' ||
      Array.isArray(s.lastLesson) ||
      Object.entries(s.lastLesson).some(
        ([b, l]) => !/^[1-6]$/.test(b) || !Number.isInteger(l) || l < 1 || l > 10,
      ))
  )
    fail()
  if (s.goal !== undefined && (!Number.isInteger(s.goal) || s.goal < 1 || s.goal > 100)) fail()
  if (
    s.days !== undefined &&
    (!s.days ||
      typeof s.days !== 'object' ||
      Array.isArray(s.days) ||
      Object.entries(s.days).some(
        ([key, d]) =>
          !/^\d{4}-\d{2}-\d{2}$/.test(key) ||
          !d ||
          ![d.attempts, d.correct, d.newWords, d.reviews].every((n) => Number.isSafeInteger(n) && n >= 0) ||
          d.correct > d.attempts,
      ))
  )
    fail()
  for (const [k, r] of Object.entries(s.results)) {
    const m = r?.memory
    if (
      m !== undefined &&
      (!m ||
        ![0, 1, 2, 3].includes(m.state) ||
        ![m.stability, m.difficulty, m.scheduled_days, m.learning_steps, m.reps, m.lapses].every(
          (n) => Number.isFinite(n) && n >= 0,
        ) ||
        m.difficulty > 10 ||
        m.stability > 1e6 ||
        ![m.scheduled_days, m.learning_steps, m.reps, m.lapses].every(Number.isSafeInteger))
    )
      fail()

    if (
      (!keys.has(k) && !labKey(k)) ||
      (r?.label !== undefined && (typeof r.label !== 'string' || r.label.length > 160)) ||
      !r ||
      ![r.attempts, r.correct, r.streak, r.updated, r.due].every((n) => Number.isSafeInteger(n) && n >= 0) ||
      r.correct > r.attempts ||
      r.streak > r.correct ||
      r.attempts === 0
    )
      fail()
  }
  return s
}
export async function init(ids: Set<string>, keys: Set<string>) {
  // The tab can close before IndexedDB commits. Recover the last pending write first.
  let pending: string | null = null
  try {
    pending = localStorage.getItem(key)
  } catch {
    /* IndexedDB may still work. */
  }
  let saved: State | undefined
  try {
    saved = await get(key)
  } catch {
    /* localStorage is the fallback. */
  }
  try {
    if (pending) state.value = validate(JSON.parse(pending), ids, keys)
    else if (saved) state.value = validate(saved, ids, keys)
    storage.value = '已保存在本机'
  } catch {
    try {
      if (saved) state.value = validate(saved, ids, keys)
    } catch {
      /* keep initial state */
    }
    storage.value = '旧记录无法完整加载，请检查备份'
  }
  let revision = 0
  watch(
    state,
    async (s) => {
      const data = JSON.stringify(s),
        current = ++revision
      let journal = false
      try {
        localStorage.setItem(key, data)
        journal = true
      } catch {
        // A large history may no longer fit in localStorage.
        try {
          localStorage.removeItem(key)
        } catch {
          /* storage disabled */
        }
      }
      try {
        await set(key, JSON.parse(data))
      } catch {
        if (current === revision) storage.value = journal ? '浏览器本地存储' : '无法保存，请导出备份'
        return
      }
      if (current !== revision) return
      storage.value = '已保存在本机'
      try {
        if (journal && localStorage.getItem(key) === data) localStorage.removeItem(key)
      } catch {
        /* the durable write already succeeded */
      }
    },
    { deep: true },
  )
}
export function mark(key: string, pass: boolean, label?: string) {
  const updated = Date.now(),
    r = state.value.results[key]
  const old = r?.memory
    ? { ...r.memory, due: new Date(r.due), last_review: new Date(Math.min(r.updated, updated)) }
    : createEmptyCard(updated)
  const { due, last_review, ...memory } = scheduler.next(old, updated, pass ? Rating.Good : Rating.Again).card
  const days = (state.value.days ??= {}),
    today = localDate(updated)
  const d = days[today] || { attempts: 0, correct: 0, newWords: 0, reviews: 0 }
  const prefix = wordModes.find((p) => key.startsWith(p))
  if (prefix && !seen(key.slice(prefix.length))) d.newWords++
  if (r) d.reviews++
  d.attempts++
  d.correct += Number(pass)
  days[today] = d
  state.value.results[key] = {
    attempts: (r?.attempts || 0) + 1,
    correct: (r?.correct || 0) + Number(pass),
    streak: pass ? (r?.streak || 0) + 1 : 0,
    updated,
    due: due.getTime(),
    memory,
    label: label?.slice(0, 160) || r?.label,
  }
}
