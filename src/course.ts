import { acceptedSpellings } from './spellings'
import { numberQuestions } from './numbers'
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
export const forms = new Map<string, ConjugationResult[]>()
for (const w of words) {
  const a = lessonForms(w)
  if (a.length) forms.set(w.id, a)
}
export const verbs = words.filter((w) => forms.has(w.id))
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
export const tasks = new Map<string, Task>()
function add(t: Task) {
  tasks.set(t.id, t)
}
for (const w of words) {
  const variants = acceptedSpellings(w)
  const q = { word: w.id, prompt: w.ko, answer: w.zh, explain: w.ko + ' · ' + w.zh, speak: w.ko }
  add({ ...q, id: 'card:' + w.id, type: '词卡复习', hint: '回想中文意思，选出正确答案。' })
  add({ ...q, id: 'choice:' + w.id, type: '选择中文', hint: '选出对应的中文意思。' })
  add({
    ...q,
    id: 'write:' + w.id,
    type: '韩语默写',
    hint: '根据中文写出韩语。',
    prompt: w.zh,
    answer: w.ko,
    alternatives: variants,
    speak: undefined,
  })
  add({
    ...q,
    id: 'listen:' + w.id,
    type: '韩语听写',
    hint: '听录音，写出听到的韩语。',
    prompt: '再听一遍',
    answer: w.ko,
    alternatives: variants,
  })
  for (const f of forms.get(w.id) || [])
    add({
      word: w.id,
      id: 'form:' + w.id + ':' + f.form,
      type: '词形活用',
      prompt: w.ko,
      hint: f.labelZh,
      answer: f.surface,
      explain: f.ruleNote,
      options: forms.get(w.id)!.map((x) => x.surface),
    })
}
for (const t of numberQuestions()) add(t)
for (const [i, [hint, prompt, answer, explain]] of quiz.entries())
  add({ id: 'grammar:' + i, type: '语法填空', hint, prompt, answer, explain, options: quiz.map((q) => q[2]) })
for (const g of grammar) {
  const example = g.examples[0]
  add({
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
  })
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
  const entry = words.find((w) => w.id === t.word)
  const pool =
    t.options ||
    words
      .filter((w) => w.book === entry?.book && w.lesson === entry?.lesson && w.ko !== entry?.ko)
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
