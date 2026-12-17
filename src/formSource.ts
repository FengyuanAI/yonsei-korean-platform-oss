import { get, set } from 'idb-keyval'
import { words } from './course'
import type { Bank, Row, Sentence } from './formLibrary'
import { twelve, groups } from './engines/paradigm'
import notes from '../data/form-lemmas.json'

const extras: [string, string, string, number][] = [
  ['걷다', '收取、收起', '动', 1],
  ['묻다', '埋、沾上', '动', 1],
  ['낫다', '痊愈', '动', 4],
  ['낫다', '更好', '形', 4],
  ['낳다', '生育', '动', 7],
  ['이르다', '时间早', '形', 9],
  ['이르다', '到达', '动', 10],
  ['쓰다', '写', '动', 11],
  ['쓰다', '苦', '形', 11],
  ['늦다', '迟到', '动', 21],
  ['늦다', '晚', '形', 22],
  ['머무르다', '停留', '动', 9],
  ['머물다', '停留', '动', 12],
  ['뵈다', '拜见', '动', 18],
  ['학생이다', '是学生', '判', 15],
  ['의사이다', '是医生', '判', 15],
  ['옷을 입다', '穿衣服', '动', 3],
  ['사진을 찍다', '拍照', '动', 21],
  ['듣다', '听', '动', 0],
  ['춥다', '冷', '形', 2],
  ['짓다', '建造', '动', 4],
  ['따르다', '遵照', '动', 11],
  ['들르다', '顺路去', '动', 11],
  ['치르다', '举行', '动', 11],
  ['돕다', '帮助', '动', 2],
  ['푸르다', '青翠', '形', 10],
  ['좁다', '窄', '形', 3],
  ['하얗다', '白', '形', 6],
]
function base() {
  const map = new Map<string, Row>()
  function add(ko: string, zh: string, pos: string, g: number, id?: string, b = 0, at = '辨析补例') {
    const key = [ko, pos, g].join(':')
    let row = map.get(key)
    if (!row) {
      let answers: string[] | undefined
      row = {
        ko,
        zh,
        pos,
        g,
        trap: g < 14,
        ids: [],
        refs: [],
        get forms() {
          return (answers ??= twelve(ko, pos, g))
        },
      }
      map.set(key, row)
    }
    if (!id && row.ids.length) return
    if (id) row.ids.push(id)
    row.refs.push({ b, at, zh, tag: '' })
  }
  for (const w of words) {
    const n = notes[w.id as keyof typeof notes]
    if (!n) continue
    add(
      String(n[0]),
      w.zh,
      String(n[1]),
      Number(n[2]),
      w.id,
      w.book,
      w.book + ' 册 · 第 ' + w.lesson + ' 课 · 单元 ' + w.unit,
    )
  }
  for (const args of extras) add(...args)
  return [...map.values()]
}
const examples: Sentence[] = [
  ['51', '이번 모임에 참석하려고 합니다.', '我想参加这次聚会。', '참석하려고 합니다'],
  ['51', '장소를 알려 주시면 감사하겠습니다.', '如能告知地点，将非常感谢。', '알려 주시면 감사하겠습니다'],
  ['51', '열 시까지 도착하시기 바랍니다.', '请在十点前到达。', '도착하시기 바랍니다'],
  ['52', '길이 막히면 지하철을 타는 것이 좋다.', '堵车时最好乘地铁。', '타는 것이 좋다'],
  ['52', '시간이 부족하면 실수하기 쉽다.', '时间不够就容易出错。', '실수하기 쉽다'],
  ['52', '기온이 떨어져서 난방비가 늘었다.', '由于气温下降，取暖费增加了。', '늘었다'],
  ['53', '시민 200명을 대상으로 설문 조사를 실시했다.', '以两百位市民为对象进行了问卷调查。', '실시했다'],
  ['53', '독서율은 32%에서 38%로 증가했다.', '阅读率由 32% 上升到 38%。', '증가했다'],
  ['53', '기차를 선택한 사람이 전체의 절반을 차지했다.', '选择火车的人占总人数的一半。', '차지했다'],
].map(([kind, ko, zh, end]) => ({ kind, ko, zh, end }))
export const initialBank = (): Bank => ({ version: 1, rows: base(), examples })
export const allowImport = true
const storageKey = 'korean-study-room:form-bank:1'
function merge(pack: Bank): Bank {
  const str = (v: unknown) => typeof v === 'string' && v.length < 500
  if (
    pack.version !== 1 ||
    !Array.isArray(pack.rows) ||
    !pack.rows.length ||
    pack.rows.length > 6000 ||
    !pack.rows.every(
      (r) =>
        str(r.ko) &&
        r.ko.endsWith('다') &&
        str(r.zh) &&
        ['动', '形', '判'].includes(r.pos) &&
        Number.isInteger(r.g) &&
        groups[r.g] &&
        (!r.alias || str(r.alias)) &&
        Array.isArray(r.forms) &&
        r.forms.length === 12 &&
        r.forms.every((s) => str(s) && s.length) &&
        Array.isArray(r.ids) &&
        r.ids.every(str) &&
        Array.isArray(r.refs) &&
        r.refs.length &&
        r.refs.every((t) => Number.isInteger(t.b) && str(t.at) && str(t.zh) && str(t.tag)),
    ) ||
    !Array.isArray(pack.examples) ||
    !pack.examples.every((e) => str(e.ko) && str(e.kind) && str(e.zh) && str(e.end))
  )
    throw Error('数据包格式不正确')
  const result = initialBank()
  const key = (r: Row) => [r.ko, r.pos, r.g].join(':')
  const existing = new Map(result.rows.map((r) => [key(r), r]))
  for (const r of pack.rows) {
    const prev = existing.get(key(r))
    // A local file may only refer to cards already associated with this lemma.
    existing.set(key(r), { ...r, ids: prev?.ids || [], trap: r.trap || !!prev?.trap })
  }
  return { version: 1, rows: [...existing.values()], examples: [...result.examples, ...pack.examples] }
}
export async function restoreBank() {
  const pack = await get<Bank>(storageKey)
  return pack ? merge(pack) : undefined
}
export async function importBank(file: File) {
  if (file.size > 8000000) throw Error('文件过大')
  const incoming: Bank = JSON.parse(await file.text())
  merge(incoming) // Validate the entire input before saving anything.
  const saved = await get<Bank>(storageKey)
  const unique = new Map<string, Row>()
  const lines = new Map<string, Sentence>()
  for (const data of saved ? [saved, incoming] : [incoming]) {
    for (const r of data.rows) {
      const id = [r.ko, r.pos, r.g].join(':')
      const prev = unique.get(id)
      if (!prev) {
        unique.set(id, r)
        continue
      }
      const refs = new Map([...prev.refs, ...r.refs].map((s) => [JSON.stringify(s), s]))
      unique.set(id, { ...prev, refs: [...refs.values()] })
    }
    for (const e of data.examples) if (!lines.has(e.ko)) lines.set(e.ko, e)
  }
  const pack = { version: 1, rows: [...unique.values()], examples: [...lines.values()] }
  const result = merge(pack)
  await set(storageKey, pack)
  return result
}
