import { parts } from '../src/roots.ts'
import { Converter } from 'opencc-js'
import fs from 'node:fs'
const simple = Converter({ from: 'tw', to: 'cn' })
const words = [1, 2, 3, 4, 5, 6].flatMap((b) =>
  JSON.parse(fs.readFileSync('data/vocabulary/book' + b + '.json', 'utf8')),
)
const families = new Map()
for (const word of words) {
  for (const { ch, sound } of parts(word)) {
    if (!families.has(ch)) families.set(ch, { ch, alias: simple(ch), ids: new Set(), counts: {} })
    const f = families.get(ch)
    f.ids.add(word.id)
    if (sound) f.counts[sound] = (f.counts[sound] || 0) + 1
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
