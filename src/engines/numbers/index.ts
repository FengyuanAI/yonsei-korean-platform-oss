import type { PronunciationResult } from '../../../shared/index.ts'
import { analyzePronunciation } from '../pronunciation/index.ts'

export type NumberSystem = 'sino' | 'native'
export type NumberQuizMode = 'sino' | 'native' | 'determiner' | 'time' | 'mixed'

export interface NumberExample {
  system: NumberSystem | 'mixed'
  labelZh: string
  expression: string
  meaningZh: string
  pronounced: string
}

export interface NativeKoreanForm {
  text: string
  determiner: string
  parts: string[]
  changed: boolean
  rule: string
}

export interface NumberBreakdown {
  value: number
  sino: string
  sinoParts: string[]
  sinoPronunciation: PronunciationResult
  native: string | null
  nativeParts: string[]
  nativeDeterminer: string | null
  determinerChanged: boolean
  determinerRule: string
  examples: NumberExample[]
}

export interface NumberQuizItem {
  id: string
  mode: NumberQuizMode
  labelZh: string
  value: number
  prompt: string
  hint: string
  answer: string
  alternatives: string[]
  options: string[]
  explain: string
  pronounced: string
}

const SINO_DIGITS = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'] as const
const NATIVE_UNITS = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'] as const
const NATIVE_DETS = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'] as const
const NATIVE_TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'] as const

export function toSinoKorean(n: number): { text: string; parts: string[] } {
  const num = Math.round(n)
  if (!Number.isFinite(num) || num < 0 || num > 99999) {
    throw new RangeError(`toSinoKorean supports integers 0..99999, got ${n}`)
  }
  if (num === 0) return { text: '영', parts: ['영'] }

  const parts: string[] = []
  const units: [number, string][] = [
    [10000, '만'],
    [1000, '천'],
    [100, '백'],
    [10, '십'],
  ]

  let rem = num
  for (const [unitVal, unitChar] of units) {
    const d = Math.floor(rem / unitVal)
    if (d > 0) {
      parts.push((d === 1 ? '' : SINO_DIGITS[d]) + unitChar)
      rem %= unitVal
    }
  }
  if (rem > 0) parts.push(SINO_DIGITS[rem])

  // Put a standard space after 만 when followed by smaller digits
  let text = ''
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]
    text += p
    if (p.endsWith('만') && i < parts.length - 1) text += ' '
  }
  return { text, parts }
}

export function toNativeKorean(n: number): NativeKoreanForm | null {
  const num = Math.round(n)
  if (!Number.isFinite(num) || num < 1 || num > 99) return null

  const tens = Math.floor(num / 10)
  const ones = num % 10
  const text = NATIVE_TENS[tens] + NATIVE_UNITS[ones]
  const determiner = num === 20 ? '스무' : NATIVE_TENS[tens] + NATIVE_DETS[ones]
  const parts = [NATIVE_TENS[tens], NATIVE_UNITS[ones]].filter(Boolean)
  const changed = text !== determiner

  let rule = '接量词时保持原形不变。'
  if (num === 20) {
    rule = '单独的 20 接量词时：스물 → 스무（注意 21 是 스물한，不是 스무한）。'
  } else if (changed) {
    rule = `个位 ${NATIVE_UNITS[ones]} 接量词时缩略为 ${NATIVE_DETS[ones]}：${text} → ${determiner}。`
  }

  return { text, determiner, parts, changed, rule }
}

export function formatKoreanMonth(month: number): { expression: string; note: string; pronounced: string } {
  const m = Math.round(month)
  if (m < 1 || m > 12) throw new RangeError(`Month must be 1..12, got ${month}`)
  if (m === 6) {
    return {
      expression: '유월',
      note: '特例：6 月读作 유월（不用 육월）。',
      pronounced: '유월',
    }
  }
  if (m === 10) {
    return {
      expression: '시월',
      note: '特例：10 月读作 시월（不用 십월）。',
      pronounced: '시월',
    }
  }
  const sino = toSinoKorean(m).text
  const expression = `${sino}월`
  return {
    expression,
    note: '月份使用汉字数词 + 월。',
    pronounced: analyzePronunciation(expression).pronounced,
  }
}

export function formatKoreanTime(
  hour: number,
  minute: number,
): { expression: string; meaningZh: string; pronounced: string; note: string; alternatives: string[] } {
  const h = Math.round(hour)
  const m = Math.round(minute)
  if (h < 1 || h > 12) throw new RangeError(`Hour must be 1..12, got ${hour}`)
  if (m < 0 || m > 59) throw new RangeError(`Minute must be 0..59, got ${minute}`)

  const hNative = toNativeKorean(h)!
  const hourPart = `${hNative.determiner} 시`
  if (m === 0) {
    return {
      expression: hourPart,
      meaningZh: `${h}点`,
      pronounced: analyzePronunciation(hourPart).pronounced,
      note: '整点：小时用固有数词（接 시 变形）。',
      alternatives: [`${hNative.determiner}시`],
    }
  }

  const mSino = toSinoKorean(m).text
  const expression = `${hourPart} ${mSino} 분`
  const alternatives = [`${hNative.determiner}시 ${mSino}분`, `${hNative.determiner}시${mSino}분`]
  let note = '时间规则：小时用固有数词（시 前变形），分钟用汉字数词（분）。'
  if (m === 30) {
    alternatives.push(`${hourPart} 반`, `${hNative.determiner}시 반`)
    note += ' 30 分也可说成 반（半）。'
  }
  return {
    expression,
    meaningZh: `${h}点${m}分`,
    pronounced: analyzePronunciation(expression).pronounced,
    note,
    alternatives,
  }
}

export function analyzeNumber(n: number): NumberBreakdown {
  const value = Math.min(99999, Math.max(0, Math.round(n)))
  const sinoInfo = toSinoKorean(value)
  const nativeInfo = toNativeKorean(value)
  const sinoPronunciation = analyzePronunciation(sinoInfo.text)

  const examples: NumberExample[] = []

  if (value >= 1 && value <= 59) {
    const expr = `${sinoInfo.text} 분`
    examples.push({
      system: 'sino',
      labelZh: '分钟',
      expression: expr,
      meaningZh: `${value}分钟`,
      pronounced: analyzePronunciation(expr).pronounced,
    })
  }
  if (value >= 1 && value <= 12) {
    const mon = formatKoreanMonth(value)
    examples.push({
      system: 'sino',
      labelZh: '月份',
      expression: mon.expression,
      meaningZh: `${value}月`,
      pronounced: mon.pronounced,
    })
  }
  if (value >= 1 && value <= 31) {
    const expr = `${sinoInfo.text} 일`
    examples.push({
      system: 'sino',
      labelZh: '日期',
      expression: expr,
      meaningZh: `${value}号 / ${value}天`,
      pronounced: analyzePronunciation(expr).pronounced,
    })
  }
  if (value >= 1) {
    const wonExpr = `${sinoInfo.text} 원`
    examples.push({
      system: 'sino',
      labelZh: '金额',
      expression: wonExpr,
      meaningZh: `${value}韩元`,
      pronounced: analyzePronunciation(wonExpr).pronounced,
    })
  }

  if (nativeInfo) {
    const gae = `${nativeInfo.determiner} 개`
    examples.push({
      system: 'native',
      labelZh: '个数',
      expression: gae,
      meaningZh: `${value}个`,
      pronounced: analyzePronunciation(gae).pronounced,
    })
    const sal = `${nativeInfo.determiner} 살`
    examples.push({
      system: 'native',
      labelZh: '年龄',
      expression: sal,
      meaningZh: `${value}岁`,
      pronounced: analyzePronunciation(sal).pronounced,
    })
    const myeong = `${nativeInfo.determiner} 명`
    examples.push({
      system: 'native',
      labelZh: '人数',
      expression: myeong,
      meaningZh: `${value}个人`,
      pronounced: analyzePronunciation(myeong).pronounced,
    })
    if (value <= 12) {
      const si = `${nativeInfo.determiner} 시`
      examples.push({
        system: 'native',
        labelZh: '点钟',
        expression: si,
        meaningZh: `${value}点`,
        pronounced: analyzePronunciation(si).pronounced,
      })
    }
  }

  return {
    value,
    sino: sinoInfo.text,
    sinoParts: sinoInfo.parts,
    sinoPronunciation,
    native: nativeInfo?.text ?? null,
    nativeParts: nativeInfo?.parts ?? [],
    nativeDeterminer: nativeInfo?.determiner ?? null,
    determinerChanged: nativeInfo?.changed ?? false,
    determinerRule: nativeInfo
      ? nativeInfo.rule
      : '固有数词只用于 1–99；0 以及 100 以上均使用汉字数词。',
    examples,
  }
}

export function normalizeNumberAnswer(text: string): string {
  return String(text || '')
    .normalize('NFC')
    .replace(/\s+/g, '')
    .trim()
}

export function checkNumberAnswer(
  input: string,
  expected: string,
  alternatives: string[] = [],
): boolean {
  const norm = normalizeNumberAnswer(input)
  if (!norm) return false
  return [expected, ...alternatives].map(normalizeNumberAnswer).includes(norm)
}

function uniqueOptions(answer: string, candidates: string[]): string[] {
  const out = [answer]
  for (const c of candidates) {
    if (c && !out.includes(c)) out.push(c)
    if (out.length === 4) break
  }
  return out
}

export function buildNumberQuizItem(mode: NumberQuizMode, seedValue?: number): NumberQuizItem {
  const pick = (min: number, max: number) =>
    seedValue !== undefined
      ? Math.min(max, Math.max(min, Math.round(seedValue)))
      : min + Math.floor(Math.random() * (max - min + 1))

  if (mode === 'time') {
    const hour = seedValue !== undefined ? ((Math.max(1, Math.round(seedValue)) - 1) % 12) + 1 : pick(1, 12)
    const minutesPool = [0, 10, 15, 20, 30, 40, 45, 50]
    const minute =
      seedValue !== undefined
        ? minutesPool[Math.abs(Math.round(seedValue)) % minutesPool.length]
        : minutesPool[Math.floor(Math.random() * minutesPool.length)]
    const t = formatKoreanTime(hour, minute)
    const wrongHourSino = `${toSinoKorean(hour).text} 시${minute ? ' ' + toSinoKorean(minute).text + ' 분' : ''}`
    const wrongMinNative = minute > 0 ? `${toNativeKorean(hour)!.determiner} 시 ${toNativeKorean(minute)!.text} 분` : `${toNativeKorean(hour)!.text} 시`
    const wrongUndet = `${toNativeKorean(hour)!.text} 시${minute ? ' ' + toSinoKorean(minute).text + ' 분' : ''}`
    const altHour = formatKoreanTime(((hour) % 12) + 1, minute).expression
    return {
      id: `num:time:${hour}:${minute}`,
      mode: 'time',
      labelZh: '时间表达（固有+汉字）',
      value: hour * 100 + minute,
      prompt: t.meaningZh,
      hint: '小时用固有数词（시 前变形），分钟用汉字数词。',
      answer: t.expression,
      alternatives: t.alternatives,
      options: uniqueOptions(t.expression, [wrongHourSino, wrongMinNative, wrongUndet, altHour]),
      explain: t.note,
      pronounced: t.pronounced,
    }
  }

  if (mode === 'determiner') {
    const trapNums = [1, 2, 3, 4, 11, 12, 13, 14, 20, 21, 22, 23, 24, 31, 32, 43, 54]
    const n =
      seedValue !== undefined
        ? Math.min(99, Math.max(1, Math.round(seedValue)))
        : trapNums[Math.floor(Math.random() * trapNums.length)]
    const nat = toNativeKorean(n)!
    const answer = `${nat.determiner} 개`
    const wrongUnchanged = `${nat.text} 개`
    const wrongSino = `${toSinoKorean(n).text} 개`
    const wrongSeumu = n >= 21 && n <= 29 ? `스무${NATIVE_DETS[n % 10]} 개` : `${toNativeKorean(Math.min(99, n + 1))!.determiner} 개`
    const fallback = `${toNativeKorean(n > 1 ? n - 1 : 2)!.determiner} 개`
    return {
      id: `num:det:${n}`,
      mode: 'determiner',
      labelZh: '固有数词 + 量词变形',
      value: n,
      prompt: `${n}个（+ 개）`,
      hint: '注意 하나/둘/셋/넷/스물 接量词时的缩略变化。',
      answer,
      alternatives: [`${nat.determiner}개`],
      options: uniqueOptions(answer, [wrongUnchanged, wrongSino, wrongSeumu, fallback]),
      explain: nat.rule,
      pronounced: analyzePronunciation(answer).pronounced,
    }
  }

  if (mode === 'native') {
    const n = pick(1, 99)
    const nat = toNativeKorean(n)!
    const near1 = toNativeKorean(n < 99 ? n + 1 : n - 1)!.text
    const near10 = toNativeKorean(n + 10 <= 99 ? n + 10 : Math.max(1, n - 10))!.text
    const sinoTrap = toSinoKorean(n).text
    return {
      id: `num:native:${n}`,
      mode: 'native',
      labelZh: '固有数词',
      value: n,
      prompt: String(n),
      hint: '写出或选出对应的固有数词（원형）。',
      answer: nat.text,
      alternatives: [],
      options: uniqueOptions(nat.text, [sinoTrap, near1, near10, nat.determiner]),
      explain: `${n} 的固有数词为 ${nat.text}（${nat.parts.join(' + ')}）；${nat.rule}`,
      pronounced: analyzePronunciation(nat.text).pronounced,
    }
  }

  if (mode === 'sino') {
    const n = pick(1, 99)
    const sino = toSinoKorean(n)
    const nativeTrap = toNativeKorean(n)!.text
    const near1 = toSinoKorean(n < 99 ? n + 1 : n - 1).text
    const near10 = toSinoKorean(n + 10 <= 99 ? n + 10 : Math.max(1, n - 10)).text
    return {
      id: `num:sino:${n}`,
      mode: 'sino',
      labelZh: '汉字数词',
      value: n,
      prompt: String(n),
      hint: '写出或选出对应的汉字数词（한자어 수사）。',
      answer: sino.text,
      alternatives: [],
      options: uniqueOptions(sino.text, [nativeTrap, near1, near10]),
      explain: `${n} 的汉字数词为 ${sino.text}（${sino.parts.join(' + ')}），常用于分钟、日期、价格、电话号码。`,
      pronounced: analyzePronunciation(sino.text).pronounced,
    }
  }

  // mixed: alternate cleanly across sino / native / determiner / time
  const subModes: Exclude<NumberQuizMode, 'mixed'>[] = ['sino', 'native', 'determiner', 'time']
  const chosen =
    seedValue !== undefined
      ? subModes[Math.abs(Math.round(seedValue)) % subModes.length]
      : subModes[Math.floor(Math.random() * subModes.length)]
  return buildNumberQuizItem(chosen, seedValue)
}
