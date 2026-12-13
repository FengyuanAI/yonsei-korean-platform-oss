export const HANGUL_BASE = 0xac00
export const HANGUL_LAST = 0xd7a3

export const CHO = [
  'ㄱ',
  'ㄲ',
  'ㄴ',
  'ㄷ',
  'ㄸ',
  'ㄹ',
  'ㅁ',
  'ㅂ',
  'ㅃ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅉ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ',
] as const

export const JUNG = [
  'ㅏ',
  'ㅐ',
  'ㅑ',
  'ㅒ',
  'ㅓ',
  'ㅔ',
  'ㅕ',
  'ㅖ',
  'ㅗ',
  'ㅘ',
  'ㅙ',
  'ㅚ',
  'ㅛ',
  'ㅜ',
  'ㅝ',
  'ㅞ',
  'ㅟ',
  'ㅠ',
  'ㅡ',
  'ㅢ',
  'ㅣ',
] as const

export const JONG = [
  '',
  'ㄱ',
  'ㄲ',
  'ㄳ',
  'ㄴ',
  'ㄵ',
  'ㄶ',
  'ㄷ',
  'ㄹ',
  'ㄺ',
  'ㄻ',
  'ㄼ',
  'ㄽ',
  'ㄾ',
  'ㄿ',
  'ㅀ',
  'ㅁ',
  'ㅂ',
  'ㅄ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ',
] as const

export type Cho = (typeof CHO)[number]
export type Jung = (typeof JUNG)[number]
export type Jong = (typeof JONG)[number]

export interface SyllableParts {
  cho: Cho
  jung: Jung
  jong: Jong
  choIdx: number
  jungIdx: number
  jongIdx: number
}

export function isHangulSyllable(ch: string): boolean {
  if (!ch) return false
  const code = ch.charCodeAt(0)
  return code >= HANGUL_BASE && code <= HANGUL_LAST
}

export function hasAnyHangulSyllable(text: string): boolean {
  for (const ch of text) {
    if (isHangulSyllable(ch)) return true
  }
  return false
}

export function decomposeSyllable(ch: string): SyllableParts | null {
  if (!isHangulSyllable(ch)) return null
  const offset = ch.charCodeAt(0) - HANGUL_BASE
  const choIdx = Math.floor(offset / 588)
  const jungIdx = Math.floor((offset % 588) / 28)
  const jongIdx = offset % 28
  return {
    cho: CHO[choIdx],
    jung: JUNG[jungIdx],
    jong: JONG[jongIdx],
    choIdx,
    jungIdx,
    jongIdx,
  }
}

export function composeSyllable(cho: Cho, jung: Jung, jong: Jong = ''): string {
  const choIdx = CHO.indexOf(cho)
  const jungIdx = JUNG.indexOf(jung)
  const jongIdx = JONG.indexOf(jong)
  if (choIdx < 0 || jungIdx < 0 || jongIdx < 0) {
    throw new Error(`Invalid Hangul jamo: cho=${cho} jung=${jung} jong=${jong}`)
  }
  return String.fromCharCode(HANGUL_BASE + choIdx * 588 + jungIdx * 28 + jongIdx)
}

export function hasBatchim(word: string): boolean {
  const trimmed = word.trim()
  if (!trimmed) return false
  const last = trimmed[trimmed.length - 1]
  const parts = decomposeSyllable(last)
  return Boolean(parts && parts.jong !== '')
}

export function getLastSyllableParts(word: string): SyllableParts | null {
  const trimmed = word.trim()
  if (!trimmed) return null
  return decomposeSyllable(trimmed[trimmed.length - 1])
}

export function replaceLastSyllable(word: string, replacement: string): string {
  return word.slice(0, -1) + replacement
}

export function isYangVowel(jung: Jung): boolean {
  return jung === 'ㅏ' || jung === 'ㅗ'
}

export function stripDisplayBrackets(text: string): string {
  return text
    .trim()
    .replace(/^\[+|\]+$/g, '')
    .trim()
}
