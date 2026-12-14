// Parse the same Hanja spans for both the word card and the full family index.
export function* parts(word: { ko: string; hanja?: string }) {
  const h = (word.hanja || '').replace(/\(固\)|敬语终结|敬语|固有词|外来词/g, '')
  for (const part of h.split('+')) {
    const pieces = part.match(/\(([^()]+)\)/)
    const script = pieces ? pieces[1] : part.trim()
    const korean = pieces ? part.split('(')[0].trim() : word.ko
    const clean = korean.replace(/[^가-힣]/g, '')
    const aligned = script.replace(/[^가-힣\p{Script=Han}]/gu, '')
    for (const [i, ch] of Array.from(aligned).entries()) {
      if (!/\p{Script=Han}/u.test(ch)) continue
      yield { ch, sound: clean.length === aligned.length ? clean[i] : undefined }
    }
  }
}
export function rootsOf(word: { ko: string; hanja?: string }) {
  return [...new Set(Array.from(parts(word), (part) => part.ch))]
    .sort((a, b) => (word.hanja?.indexOf(a) ?? 0) - (word.hanja?.indexOf(b) ?? 0))
    .map((ch) => ({ ch }))
}
