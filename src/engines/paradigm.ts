import { conjugate } from './conjugation/index.ts'
import { composeSyllable, getLastSyllableParts as last } from './hangul.ts'

export const groups = [
  'ㄷ 不规则',
  'ㄷ 规则保留',
  'ㅂ 不规则',
  'ㅂ 规则保留',
  'ㅅ 不规则',
  'ㅅ 规则保留',
  'ㅎ 不规则',
  'ㅎ 规则与缩约',
  'ㄹ 收音脱落',
  '르 不规则',
  '러 不规则',
  'ㅡ 脱落',
  '特殊形式与缩略',
  '敬语形式',
  '있다 与 없다 类',
  '名词 + 이다',
  '되다 类',
  '元音简化',
  'ㅗ、ㅜ、ㅚ 合音',
  'ㅣ 与 어 缩合',
  '元音分写',
  '其他收音动词',
  '其他收音形容词',
  '하다 动词',
  '하다 形容词',
]
export const slots = [
  '现在礼貌',
  '过去礼貌',
  '正式陈述',
  '条件',
  '理由',
  '连接',
  '现在定语',
  '过去定语',
  '预期定语',
  '并列',
  '转折',
  '书面平叙',
]
export const endings = [
  '-아/어요',
  '-았/었어요',
  '-ㅂ/습니다',
  '-(으)면',
  '-(으)니까',
  '-아/어서',
  '-는 / -(으)ㄴ',
  '-(으)ㄴ / -았/었던',
  '-(으)ㄹ',
  '-고',
  '-지만',
  '-ㄴ/는다 / -다',
]
const irregular: Record<number, string> = {
  0: 'ㄷ',
  2: 'ㅂ',
  4: 'ㅅ',
  6: 'ㅎ',
  8: 'ㄹ',
  9: '르',
  10: '러',
  11: 'ㅡ',
}
export const hints = [
  '在元音词尾前，词干末尾的 ㄷ 改作 ㄹ。接 -고 或 -는 时保留 ㄷ。',
  '这组词接元音词尾仍保留 ㄷ。可与 듣다 对照。',
  '接元音时 ㅂ 常变为 우，우 + 어 缩成 워。돕다、곱다 接 -아 时用 와。',
  '收音 ㅂ 保留，接条件词尾用 -으면。',
  '接元音词尾时去掉 ㅅ，前后元音分开读写。',
  '收音 ㅅ 保留，如 웃다 → 웃어요。',
  '注意颜色词和指示词。接 -(으)면 时去掉 ㅎ，接 -아/어 时还需改变元音。',
  '좋다、넣다 保留 ㅎ。놓다 的 놓아요 也可以缩成 놔요。',
  '接 ㄴ、ㅂ、ㅅ 开头的部分词尾时去掉 ㄹ，接 -면 时保留。',
  '接 -아/어 时，前一个音节补 ㄹ，르 变成 라 或 러。',
  '接 -어 时保留 르，词尾的 어 变成 러。注意 이르다 的具体意思。',
  '接 -아/어 时去掉 ㅡ，参考前一音节选择元音。一个音节的词干通常接 -어。',
  '注意特殊词干。把现在礼貌、正式陈述和条件形放在一起记。',
  '含尊敬词尾 -시-，礼貌体常用 -세요，过去用 -셨어요。',
  '现在定语用 -는，带 있다 或 없다 的复合词也常用这一形式。',
  '名词有收音接 이에요，无收音常接 예요。正式陈述接 입니다。',
  '되어 和 되었 可以分别缩写为 돼 和 됐。',
  '相同元音相遇时常合写，部分词干接 -어 时省掉 어。',
  '词干末尾的 ㅗ、ㅜ、ㅚ 和 -아/어 可以合成 ㅘ、ㅝ、ㅙ。',
  'ㅣ 和 -어 常合写成 ㅕ。练习时也可试试展开写法。',
  '保留两个元音。注意 쉬어요、사귀어요 的拼写。',
  '区分现在定语 -는、完成定语 -은 和书面平叙 -는다。',
  '用 -은 修饰名词，书面平叙通常保留原形。过去定语带回想的语气。',
  '하다 缩合为 해요。动词用 하는 修饰名词，书面平叙用 한다。',
  '하다 缩合为 해요。形容词用 한 修饰名词，书面平叙保留 하다。',
]
// The table always stores complete answers, including complements before the final predicate.
export function twelve(ko: string, pos: string, g: number) {
  const phrase = ko.replace(/^\((.*?)\)\s*/, '$1 ').replace('(을)', '을')
  const k = phrase.split(' ').pop()!
  const prefix = phrase.slice(0, -k.length)
  const stem = k.slice(0, -1)
  const { cho, jung, jong } = last(stem)!
  const stripped = stem.slice(0, -1) + composeSyllable(cho, jung, '')
  const beforeN = jong === 'ㄹ' ? stripped : stem
  const consonant = !!jong && jong !== 'ㄹ'
  const contracted = (end: 'ㄴ' | 'ㅂ') => stem.slice(0, -1) + composeSyllable(cho, jung, end)
  const formal = consonant ? stem + '습니다' : contracted('ㅂ') + '니다'
  const plain = pos !== '动' ? k : consonant ? stem + '는다' : contracted('ㄴ') + '다'
  const connective =
    g === 0
      ? stem.slice(0, -1) + composeSyllable(cho, jung, 'ㄹ') + '으'
      : g === 2
        ? stripped + '우'
        : g === 4
          ? stripped + '으'
          : g === 6
            ? stripped
            : k === '뵙다'
              ? '뵈'
              : stem + (consonant ? '으' : '')
  const condition = connective + '면'
  const reason = (jong === 'ㄹ' ? beforeN : connective) + '니까'
  const bare = k === '뵙다' ? '뵈다' : k
  const [a, b, m, n, l] = conjugate(
    {
      id: '',
      book: 0,
      lesson: 0,
      unit: 0,
      zh: '',
      ko: bare,
      pos: pos === '动' ? 'v' : 'adj',
      irregularType: irregular[g],
    },
    ['present', 'past', 'modifier_present', 'modifier_past', 'modifier_future'],
  ).map((v) => v.surface)
  let polite = a,
    past = b,
    join = a.slice(0, -1) + '서'
  if (pos === '判') {
    const noun = k.slice(0, -2),
      batchim = !!last(noun)?.jong
    polite = noun + (batchim ? '이에요' : '예요')
    past = noun + (batchim ? '이었어요' : '였어요')
    join = noun + (batchim ? '이어서' : '여서')
  } else if (g === 13) {
    polite = stem.slice(0, -1) + '세요'
  } else if (g === 20) {
    polite = stem + '어요'
    past = stem + '었어요'
    join = stem + '어서'
  } else if (k === '아니다') join = '아니어서'
  else if (k === '머물다') {
    polite = '머물러요'
    past = '머물렀어요'
    join = '머물러서'
  } else if (k === '그러다' || k === '이러다') {
    polite = k[0] + '래요'
    past = k[0] + '랬어요'
    join = k[0] + '래서'
  } else if (k.endsWith('놓다')) {
    const base = stem.slice(0, -1)
    polite = base + '놔요'
    past = base + '놨어요'
    join = base + '놔서'
  }
  const current = k === '뵙다' ? '뵙는' : m
  const done = pos === '动' ? n : past.slice(0, -2) + '던'
  return [
    polite,
    past,
    formal,
    condition,
    reason,
    join,
    current,
    done,
    l,
    stem + '고',
    stem + '지만',
    plain,
  ].map((x) => prefix + x)
}
