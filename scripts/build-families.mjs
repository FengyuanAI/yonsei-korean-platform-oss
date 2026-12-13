import { Converter } from 'opencc-js'
import fs from 'node:fs'
const simple = Converter({ from: 'tw', to: 'cn' })
const words = [1, 2, 3, 4, 5, 6].flatMap((b) =>
  JSON.parse(fs.readFileSync('data/vocabulary/book' + b + '.json', 'utf8')),
)
const families = new Map()
for (const word of words) {
  const h = (word.hanja || '').replace(/\(固\)|敬语终结|敬语|固有词|外来词/g, '')
  for (const part of h.split('+')) {
    const pieces = part.match(/\(([^()]+)\)/)
    const script = pieces ? pieces[1] : part.trim()
    const korean = pieces ? part.split('(')[0].trim() : word.ko
    const clean = korean.replace(/[^가-힣]/g, '')
    const aligned = script.replace(/[^가-힣\p{Script=Han}]/gu, '')
    for (const [i, ch] of Array.from(aligned).entries()) {
      if (!/\p{Script=Han}/u.test(ch)) continue
      if (!families.has(ch)) families.set(ch, { ch, alias: simple(ch), ids: new Set(), counts: {} })
      const f = families.get(ch)
      f.ids.add(word.id)
      if (clean.length === aligned.length) f.counts[clean[i]] = (f.counts[clean[i]] || 0) + 1
    }
  }
}
const out = Array.from(families.values(), ({ ch, alias, ids, counts }) => ({
  ch,
  alias,
  ids: [...ids],
  sounds: Object.keys(counts)
    .sort((a, b) => counts[b] - counts[a])
    .filter((s, i) => i === 0 || counts[s] >= 2),
})).sort((a, b) => b.ids.length - a.ids.length)
fs.writeFileSync('data/families.json', JSON.stringify(out))
console.log(
  'Indexed',
  out.length,
  'characters;',
  out.filter((f) => f.ids.length > 1).length,
  'repeat. Example',
  out.find((f) => f.ch === '學')?.sounds,
)
