import { acceptedSpellings } from './spellings'
import { numberQuestion, numberItems, practiceModes, numeralKey, type PracticeMode } from './numbers'
import { ADJ_DEFAULT_FORMS, VERB_DEFAULT_FORMS, isConjugatable } from './engines/conjugation'
type Chapter = {
  book: number
  lesson: number
  titleZh: string
  titleKo: string
  units: { unit: number; titleZh: string }[]
}
function combine<T>(sources: Record<string, unknown>) {
  return Object.keys(sources)
    .sort()
    .flatMap((key) => sources[key] as T[])
}
export const catalogue = combine<Chapter>(
  import.meta.glob('../data/lessons/book[1-6].json', { eager: true, import: 'default' }),
)
const vocab = combine<VocabItem>(
  import.meta.glob('../data/vocabulary/book[1-6].json', { eager: true, import: 'default' }),
)
const patterns = combine<GrammarItem>(
  import.meta.glob('../data/grammar/book[1-6].json', { eager: true, import: 'default' }),
)
import phonology from '../data/phonology.json'
import { lessonForms } from './lessonForms'
import { analyzePronunciation } from './engines'
import { clean, quiz } from './examples'
import type { VocabItem, GrammarItem, PhonologyRule, ConjugationResult } from '../shared'

export const words = vocab
export const grammar = patterns
export const rules = phonology as unknown as PhonologyRule[]
export const wordsById = new Map(words.map((w) => [w.id, w]))
const index = new Map<number, VocabItem[]>()
for (const w of words) {
  const id = w.book * 100 + w.lesson
  if (!index.has(id)) index.set(id, [])
  index.get(id)!.push(w)
}
export const wordsFor = (book: number, lesson: number) => index.get(book * 100 + lesson) ?? []
function formIds(w: VocabItem) {
  if (!isConjugatable(w)) return []
  if (w.book === 1 && w.lesson === 1) return w.pos === 'adj' ? ADJ_DEFAULT_FORMS : VERB_DEFAULT_FORMS
  return ['present', 'past', 'future', 'negative']
}
export const verbs = words.filter(isConjugatable)
const formCache = new Map<string, ConjugationResult[]>()
export const forms = {
  has(id: string) {
    const w = wordsById.get(id)
    return !!w && isConjugatable(w)
  },
  get(id: string) {
    if (!this.has(id)) return undefined
    if (!formCache.has(id)) formCache.set(id, lessonForms(wordsById.get(id)!))
    return formCache.get(id)
  },
}
export function pronunciation(w: VocabItem) {
  return analyzePronunciation(w.ko, w.pronunciationOverride)
}
export function label(w: VocabItem) {
  const names: Record<string, string> = {
    v: '动词',
    adj: '形容词',
    n: '名词',
    adv: '副词',
    expr: '表达',
    pron: '代词',
    particle: '助词',
    interj: '叹词',
    other: '词汇',
  }
  return names[w.pos] && w.pos !== 'other' ? names[w.pos] : w.posZh || w.pos
}
export const shuffle = <T>(items: T[]) => {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}
export type Task = {
  id: string
  type: string
  word?: string
  prompt: string
  hint: string
  answer: string
  alternatives?: string[]
  explain: string
  options?: string[]
  speak?: string
  responseAudio?: string
}
const extra = new Map<string, Task>()
function add(t: Task) {
  extra.set(t.id, t)
}
const patternById = new Map(grammar.map((g) => ['pattern:' + g.id, g]))
const numerals = new Map(
  numberItems.flatMap((item) =>
    (Object.keys(practiceModes) as PracticeMode[]).map(
      (mode) => [numeralKey(item, mode), { item, mode }] as const,
    ),
  ),
)
const modes = ['card', 'choice', 'write', 'listen']
const taskCache = new Map<string, Task>()
function wordTask(id: string, w: VocabItem, mode: string, form?: string): Task | undefined {
  if (mode === 'form') {
    const list = forms.get(w.id)
    const f = list?.find((f) => f.form === form)
    if (!f || !list) return
    return {
      word: w.id,
      id,
      type: '词形活用',
      prompt: w.ko,
      hint: f.labelZh,
      answer: f.surface,
      explain: f.ruleNote,
      options: list.map((x) => x.surface),
    }
  }
  const q = { word: w.id, prompt: w.ko, answer: w.zh, explain: w.ko + ' · ' + w.zh, speak: w.ko }
  if (mode === 'card') return { ...q, id, type: '词卡复习', hint: '回想中文意思，选出正确答案。' }
  if (mode === 'choice') return { ...q, id, type: '选择中文', hint: '选出对应的中文意思。' }
  const write = mode === 'write'
  return {
    ...q,
    id,
    type: write ? '韩语默写' : '韩语听写',
    hint: write ? '根据中文写出韩语。' : '听录音，写出听到的韩语。',
    prompt: write ? w.zh : '再听一遍',
    answer: w.ko,
    alternatives: acceptedSpellings(w),
    speak: write ? undefined : w.ko,
  }
}
export const tasks = {
  has(id: string | undefined): boolean {
    if (!id) return false
    if (extra.has(id) || numerals.has(id) || patternById.has(id)) return true
    const parts = id.split(':')
    const w = wordsById.get(parts[1])
    if (!w) return false
    return parts[0] === 'form'
      ? parts.length === 3 && formIds(w).includes(parts[2])
      : parts.length === 2 && modes.includes(parts[0])
  },
  get(id: string | undefined): Task | undefined {
    if (!id) return
    const existing = taskCache.get(id) ?? extra.get(id)
    if (existing) return existing
    if (!this.has(id)) return
    const pattern = patternById.get(id)
    const num = numerals.get(id)
    const [mode, wid, form] = id.split(':')
    const item = pattern
      ? patternTask(pattern)
      : num
        ? numberQuestion(num.item, num.mode)
        : wordTask(id, wordsById.get(wid)!, mode, form)
    if (item) taskCache.set(id, item)
    return item
  },
  *keys() {
    for (const w of words) {
      for (const mode of modes) yield mode + ':' + w.id
      for (const form of formIds(w)) yield 'form:' + w.id + ':' + form
    }
    yield* numerals.keys()
    for (const key of extra.keys()) if (key.startsWith('grammar:')) yield key
    yield* patternById.keys()
    for (const key of extra.keys()) if (key.startsWith('sound:')) yield key
  },
}
for (const [i, [hint, prompt, answer, explain]] of quiz.entries())
  add({ id: 'grammar:' + i, type: '语法填空', hint, prompt, answer, explain, options: quiz.map((q) => q[2]) })
function patternTask(g: GrammarItem): Task {
  const example = g.examples[0]
  return {
    id: 'pattern:' + g.id,
    type: '语法辨析',
    prompt: example.ko,
    speak: example.ko,
    hint: '读例句，选出句中「' + g.pattern + '」的用法。',
    answer: g.meaningZh,
    explain: example.zh + ' · ' + g.attachRule,
    options: grammar
      .filter((x) => x.book === g.book && x.lesson === g.lesson && x.pattern !== g.pattern)
      .map((x) => x.meaningZh),
  }
}
for (const r of rules) {
  for (const e of r.examples) {
    if (
      ![
        '꽃',
        '닭',
        '먹어요',
        '같이',
        '먹는',
        '설날',
        '좋다',
        '좋소',
        '좋아요',
        '학교',
        '할 수',
        '솜이불',
        '무늬',
      ].includes(e.surface)
    )
      continue
    add({
      id: 'sound:' + r.id + ':' + e.surface,
      type: '音变辨析',
      prompt: e.surface + ' → [' + e.pronounced + ']',
      hint: '这一步体现了哪条规则？',
      answer: r.title,
      explain: r.explanation,
      options: rules.map((x) => x.title),
    })
  }
}
export function optionsFor(t: Task) {
  const entry = t.word ? wordsById.get(t.word) : undefined
  const pool =
    t.options ||
    wordsFor(entry?.book ?? 0, entry?.lesson ?? 0)
      .filter((w) => w.ko !== entry?.ko)
      .map((w) => w.zh)
  return shuffle([t.answer, ...shuffle([...new Set(pool.filter((x) => x !== t.answer))]).slice(0, 3)])
}
export function check(t: Task, answer: string) {
  const normalize = (s: string) =>
    t.id.startsWith('num:write:') || (t.word && /[()~\/]/.test(t.answer))
      ? clean(s).replace(/\s+/g, '')
      : clean(s)
  return [t.answer, ...(t.alternatives || [])].map(normalize).includes(normalize(answer))
}
