import { toSinoKorean, toNativeKorean, formatKoreanTime } from './engines/numbers/index.ts'
export function native(n: number, beforeCounter = false) {
  const forms = toNativeKorean(n)
  if (!Number.isInteger(n) || !forms) throw new RangeError('1–99')
  return beforeCounter ? forms.determiner : forms.text
}
export function chinese(n: number) {
  if (!Number.isInteger(n) || n < 0 || n > 10000) throw new RangeError('0–10000')
  return toSinoKorean(n).text
}
export const groupTitles = {
  native: '固有数词',
  sino: '汉字数词',
  counter: '数量与年龄',
  money: '韩元价格',
  clock: '几点几分',
}
export type Group = keyof typeof groupTitles
export type NumberItem = { id: string; group: Group; prompt: string; ko: string; note: string; value: number }
export const numberItems: NumberItem[] = []
function add(group: Group, value: number, prompt: string, ko: string, note: string) {
  numberItems.push({ id: group + ':' + value, group, value, prompt, ko, note })
}
for (let n = 1; n <= 99; n++) {
  const t = Math.floor(n / 10) * 10
  add(
    'native',
    n,
    String(n),
    native(n),
    t && n % 10
      ? native(t) + '（' + t + '） + ' + native(n % 10) + '（' + (n % 10) + '） → ' + native(n)
      : '单独数数时读 ' + native(n) + '。搭配 개 时说 ' + native(n, true) + ' 개。',
  )
}
const big = [
  100, 101, 110, 125, 200, 250, 300, 365, 480, 500, 600, 700, 800, 900, 999, 1000, 1001, 1100, 1200, 1500,
  2000, 2300, 2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000, 6500, 7000, 7500, 8000, 8500, 9000, 9500, 9900,
  9999, 10000,
]
for (const n of [...Array.from({ length: 100 }, (_, i) => i), ...big]) {
  const breakdown = Array.from(String(n))
    .map((d, i, a) => Number(d) * 10 ** (a.length - i - 1))
    .filter(Boolean)
  const note =
    n === 0
      ? '数值 0 读 영。电话号码中的 0 常读 공。'
      : breakdown.length > 1
        ? breakdown.map((k) => chinese(k) + '（' + k + '）').join(' + ') + ' → ' + chinese(n)
        : '按十进位读数，10、100、1000 分别读 십、백、천。'
  add('sino', n, String(n), chinese(n), note)
  if (n >= 100 && n % 100 === 0)
    add(
      'money',
      n,
      n.toLocaleString('en-US') + ' 韩元',
      chinese(n) + ' 원',
      '金额用汉字数词，' + chinese(n) + ' 后面加货币单位 원。',
    )
}
for (const [i, n] of [
  1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 30, 32, 34, 40, 41,
  50, 55, 60, 70, 80, 90,
].entries()) {
  const [zh, unit] = [
    ['个苹果', '개'],
    ['名学生', '명'],
    ['岁', '살'],
  ][i % 3]!
  const form = native(n, true)
  add(
    'counter',
    n,
    n + ' ' + zh,
    form + ' ' + unit,
    '用固有数词。' +
      (form === native(n) ? '这里保留 ' + form + '。' : native(n) + ' 在量词前变成 ' + form + '。') +
      '只写数量和单位。',
  )
}
for (let h = 1; h <= 12; h++) {
  for (const m of [5, 10, 15, 25, 30, 45]) {
    const time = h + ':' + String(m).padStart(2, '0')
    add(
      'clock',
      h * 100 + m,
      time,
      formatKoreanTime(h, m).expression,
      '小时用固有数词 ' + native(h, true) + ' 시，分钟用汉字数词 ' + chinese(m) + ' 분。',
    )
  }
}
export const practiceModes = { choose: '选读音', write: '写韩语', hear: '听辨数字' }
export type PracticeMode = keyof typeof practiceModes
export const numeralKey = (item: NumberItem, mode: PracticeMode) => 'num:' + mode + ':' + item.id
export function numberQuestions() {
  return numberItems.flatMap((item) =>
    (Object.keys(practiceModes) as PracticeMode[]).map((mode) => {
      const hear = mode === 'hear'
      const other = numberItems.filter(
        (x) =>
          x.group === item.group &&
          (item.group !== 'counter' || x.ko.split(' ')[1] === item.ko.split(' ')[1]),
      )
      const byRange = other.filter(
        (x) =>
          !['sino', 'native'].includes(x.group) ||
          (item.value <= 20
            ? x.value <= 20
            : item.value < 100
              ? x.value > 20 && x.value < 100
              : x.value >= 100),
      )
      const answers = byRange.map((x) => (hear ? x.prompt : x.ko))
      return {
        id: numeralKey(item, mode),
        type: groupTitles[item.group] + ' · ' + practiceModes[mode],
        prompt: hear ? '再听一遍' : item.prompt,
        answer: hear ? item.prompt : item.ko,
        speak: hear ? item.ko : undefined,
        responseAudio: item.ko,
        explain: item.prompt + ' · ' + item.ko + '。' + item.note,
        hint: hear
          ? '听录音，选择对应的数字。'
          : item.group === 'counter'
            ? '只回答数词和量词，不写名词。'
            : item.group === 'clock'
              ? '用 시 和 분 完整读出时间。'
              : item.group === 'money'
                ? '用韩语写出金额和单位。'
                : item.group === 'native'
                  ? '用固有数词单独数数。'
                  : '用汉字数词表示这个数字。',
        alternatives:
          item.group === 'clock' && !hear && item.value % 100 === 30
            ? [item.ko.replace('삼십 분', '반')]
            : undefined,
        options: answers,
      }
    }),
  )
}
