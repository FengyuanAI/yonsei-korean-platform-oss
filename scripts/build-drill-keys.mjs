import fs from 'node:fs'
const read = (name) => JSON.parse(fs.readFileSync('data/' + name + '.json', 'utf8'))
const listening = read('listening')
const sounds = read('sounds')
const sentences = read('sentences')
const drillKeys = new Set([
  ...listening.map((t) => 'lab:listening:listen:' + t.id),
  ...sounds.quizzes.map((q) => 'lab:sounds:' + q.id),
  ...Object.values(sounds.alphabet40)
    .flat()
    .map((l) => 'lab:sounds:alphabet:' + l.letter),
  ...sounds.sevenCodas.flatMap((c) => c.examples.map((e) => 'lab:sounds:classify:' + e.surface)),
  ...sentences.scrambles.map((q) => 'lab:sentences:' + q.id),
  ...sentences.confusables.flatMap((g) => g.questions.map((q) => 'lab:sentences:' + q.id)),
])

const serialized = JSON.stringify([...drillKeys].sort()) + '\n'
const output = 'data/drill-keys.json'
if (process.argv.includes('--check')) {
  if (fs.readFileSync(output, 'utf8').trim() !== serialized.trim())
    throw Error('专项题库索引已过期，请运行 npm run prepare:assets')
} else fs.writeFileSync(output, serialized)
console.log(drillKeys.size, 'drill IDs')
