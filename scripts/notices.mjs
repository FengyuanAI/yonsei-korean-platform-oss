import fs from 'node:fs'
const read = (path) => fs.readFileSync(path, 'utf8')
const out = [read('THIRD_PARTY_LICENSES.md'), read('LICENSE'), read('public/handwriting/NOTICE.txt')]
for (const [path, info] of Object.entries(JSON.parse(read('package-lock.json')).packages)) {
  if (!path || (info.dev && path !== 'node_modules/opencc-js')) continue
  const file = fs.readdirSync(path).find((f) => /^licen[cs]e(\.txt|\.md)?$/i.test(f))
  if (!file) throw Error('Missing license for ' + path)
  out.push(path.slice('node_modules/'.length) + ' ' + info.version + '\n' + read(path + '/' + file))
}
out.push(read('node_modules/opencc-js/THIRD_PARTY_LICENSES.md'))
for (const name of fs.readdirSync('node_modules/opencc-js/LICENSES')) {
  const file = 'node_modules/opencc-js/LICENSES/' + name
  if (fs.statSync(file).isFile()) out.push(read(file))
}
fs.writeFileSync('public/CREDITS.txt', out.join('\n\n----------------\n\n'))
