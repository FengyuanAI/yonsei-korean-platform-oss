import { shallowRef } from 'vue'
import { words, grammar, tasks, type Task } from './course'
import { groups, slots, endings } from './engines/paradigm'
import { clean, contexts } from './examples'
import { initialBank } from './formSource'

export interface Source {
  b: number
  at: string
  tag: string
  zh: string
  p?: number
  bp?: number
}
export interface Row {
  ko: string
  zh: string
  pos: string
  g: number
  forms: string[]
  ids: string[]
  refs: Source[]
  trap: boolean
  alias?: string
}
export interface Sentence {
  ko: string
  zh: string
  kind: string
  end: string
}
export interface Bank {
  version: number
  rows: Row[]
  examples: Sentence[]
}
export const keyOf = (r: Row) => [r.ko, r.pos, r.g].join(':')
export const question = (r: Row, i: number) => 'grid:' + keyOf(r) + ':' + i
export const exampleKey = (e: Sentence) => 'line:' + clean(e.ko)
export const hasTag = (r: Row) => r.refs.some((s) => !!s.tag)
export const original = new Map(words.map((w) => [w.id, w]))
export const isPhrase = (r: Row) => r.forms[0].includes(' ')
export const paired = [
  ['묻다', '걷다'],
  ['낫다', '낳다'],
  ['쓰다', '늦다'],
  ['이르다', '푸르다'],
  ['들르다', '치르다', '따르다', '다르다'],
  ['돕다', '춥다', '좁다', '입다'],
  ['좋다', '그렇다', '하얗다'],
  ['머물다', '머무르다', '뵙다', '뵈다'],
  ['학생이다', '의사이다', '아니다'],
]
export function buildIndex(bank: Bank) {
  const links = new Map<string, Row>(),
    entries = new Map<string, Row>(),
    lines = new Map<string, Sentence>()
  for (const row of bank.rows) {
    entries.set(keyOf(row), row)
    for (const id of row.ids) links.set(id, row)
  }
  function include(s: { ko: string; zh: string }, kind: string) {
    const e = { kind, end: '', ...s }
    if (!lines.has(exampleKey(e))) lines.set(exampleKey(e), e)
  }
  for (const s of bank.examples) include(s, s.kind)
  for (const s of contexts.values()) include(s, '词卡')
  for (const w of words) for (const e of w.examples || []) include(e, '词卡')
  for (const item of grammar) for (const e of item.examples) include(e, '语法')
  return { entries, links, lines, rows: [...entries.values()], examples: [...lines.values()] }
}
export const library = shallowRef(buildIndex(initialBank()))
export const writingTips: Record<string, string> = {
  '51': '通知与回信 · 对收件人保持礼貌，说明目的可用 -(으)려고 합니다，请求可用 -아/어 주시면 감사하겠습니다。',
  '52': '条件与因果 · 根据前后文补足关系，建议可用 -는 것이 좋다。动词平叙用 -ㄴ/는다，形容词保留原形。',
  '53': '图表描述 · 交代调查对象与时间，起点用 에서，终点用 (으)로。报告已发生的变化时用 -았/었다。',
}
export const soundText = (s: string) => s.replace(/^\((.*?)\)\s*/, '$1 ').replace('(을)', '을')
function variants(r: Row, i: number) {
  const answer = r.forms[i],
    out = new Set<string>()
  if ([0, 1, 5, 7].includes(i)) {
    const replacements: Record<string, string> = {
      해: '하여',
      했: '하였',
      돼: '되어',
      됐: '되었',
      봐: '보아',
      봤: '보았',
      줘: '주어',
      줬: '주었',
      놔: '놓아',
      놨: '놓았',
      워: '우어',
      웠: '우었',
      춰: '추어',
      췄: '추었',
      봬: '뵈어',
      뵀: '뵈었',
    }
    const base = r.ko.split(' ').pop()!
    const offset = answer.length - [1, 2, 0, 0, 0, 1, 0, 1][i] - 1
    const ch = answer[offset]
    if (r.g === 19 || r.g === 13) {
      const end = base.at(-2)!
      if (i === 0 || i === 5 || i === 1 || r.pos !== '动')
        out.add(answer.slice(0, offset) + end + ([1, 7].includes(i) ? '었' : '어') + answer.slice(offset + 1))
    }
    if (
      replacements[ch] &&
      /(?:하다|되다|보다|주다|놓다|뵙다|추다|우다)$/.test(base) &&
      (/[해했돼됐봐봤줘줬놔놨봬뵀춰췄]/.test(ch) || r.g === 18) &&
      !/[와왔]/.test(ch) &&
      (i !== 7 || r.pos !== '动')
    ) {
      out.add(answer.slice(0, offset) + replacements[ch] + answer.slice(offset + 1))
    }
    if (r.g === 13 && i === 0) out.add(answer.replace(/세요$/, '셔요'))
  }
  if (r.pos === '判' && r.forms[0].endsWith('예요')) {
    if (i === 0) out.add(answer.replace(/예요$/, '이에요'))
    if (i === 1) out.add(answer.replace(/였어요$/, '이었어요'))
    if (i === 3 || i === 4 || i === 9 || i === 10) out.add(answer.replace(/이(면|니까|고|지만)$/, '$1'))
    if (i === 5) out.add(answer.replace(/여서$/, '이어서'))
  }
  return [...out]
}
export function newTask(id: string): Task | undefined {
  if (id.startsWith('line:')) {
    const e = library.value.lines.get(id)
    if (!e) return
    const writing = !!e.end
    return {
      id,
      type: writing ? 'TOPIK ' + e.kind + ' · 补写句尾' : '例句默写',
      prompt: writing ? clean(e.ko).slice(0, -e.end.length) + '____.' : e.zh,
      hint: writing
        ? e.zh + '（按示例补写末尾 ' + e.end.split(' ').length + ' 个词块）'
        : '按示例写出韩语，可点读提示。',
      answer: e.end || e.ko,
      alternatives: writing ? [e.ko, e.end.replace('했다', '하였다')] : [],
      explain: e.ko + ' · ' + e.zh,
      responseAudio: e.ko,
      speak: writing ? undefined : e.ko,
    }
  }
  if (!id.startsWith('grid:')) return
  const end = id.lastIndexOf(':'),
    i = Number(id.slice(end + 1)),
    r = library.value.entries.get(id.slice(5, end))
  if (!r || !Number.isInteger(i) || i < 0 || i > 12 || String(i) !== id.slice(end + 1)) return
  const lemma = i === 12
  const answer = lemma ? soundText(r.ko) : r.forms[i]
  return {
    id,
    type: lemma ? '补充默写' : '十二格 · ' + slots[i],
    prompt: lemma ? r.zh : r.ko + ' · ' + [...new Set(r.refs.map((s) => s.zh))].join(' / '),
    hint: lemma
      ? '写出韩语原形，可点读提示。'
      : slots[i] + '  ' + endings[i] + (isPhrase(r) ? ' · 请写完整短语' : ''),
    answer,
    alternatives: lemma ? [r.ko, ...(r.alias ? [r.alias] : [])] : variants(r, i),
    explain: r.ko + ' · ' + r.zh + ' · ' + groups[r.g],
    responseAudio: answer,
    speak: lemma ? answer : undefined,
  }
}
export const studyTasks = {
  has: (id: string) => tasks.has(id) || !!newTask(id),
  get(id: string) {
    if (!id) return
    const task = tasks.get(id)
    if (!task) return newTask(id)
    if (!id.startsWith('form:') || !task.word) return task
    const r = library.value.links.get(task.word)
    if (!r || r.ko !== task.prompt) return task
    const i = [
      'present',
      'past',
      '',
      '',
      '',
      '',
      'modifier_present',
      'modifier_past',
      'modifier_future',
    ].indexOf(id.split(':')[2])
    if (i < 0 || r.forms[i] === task.answer) return task
    return {
      ...task,
      answer: r.forms[i],
      options: task.options?.map((s) => (s === task.answer ? r.forms[i] : s)),
      explain: groups[r.g] + ' · ' + endings[i],
    }
  },
}
