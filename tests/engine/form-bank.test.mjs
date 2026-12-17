import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { twelve, slots, groups } from '../../src/engines/paradigm.ts'
test('twelve forms: preserve sense, preceding phrase, noun coda and irregulars', () => {
  assert.equal(twelve('안부를 묻다', '动', 0)[3], '안부를 물으면')
  assert.equal(twelve('묻다', '动', 1)[0], '묻어요')
  assert.equal(twelve('의사이다', '判', 15)[0], '의사예요')
  assert.equal(twelve('통화 중이다', '判', 15)[0], '통화 중이에요')
  assert.equal(twelve('어렵다', '形', 2)[7], '어려웠던')
  assert.equal(twelve('만들다', '动', 8)[11], '만든다')
  assert.equal(twelve('예쁘다', '形', 11)[2], '예쁩니다')
  assert.equal(twelve('하얗다', '形', 6)[4], '하야니까')
  assert.equal(twelve('이르다', '动', 10)[0], '이르러요')
  assert.equal(twelve('듣다', '动', 0)[11], '듣는다')
})
test('all sources, links, spelling, unique questions and reference forms', async () => {
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, watch: null, hmr: false, ws: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { library, studyTasks, question, exampleKey, keyOf } =
      await vite.ssrLoadModule('/src/formLibrary.ts')
    const { initialBank, allowImport } = await vite.ssrLoadModule('/src/formSource.ts')
    const { check, words } = await vite.ssrLoadModule('/src/course.ts')
    const { links, rows, lines } = library.value
    assert.equal(words.length, 4445)
    assert.equal(links.size, 1355)
    assert.equal(rows.length, initialBank().rows.length)
    assert.equal(rows.length, new Set(rows.map(keyOf)).size)
    assert.equal(groups.length, 25)
    const refs = rows.flatMap((r) => r.refs)
    for (const id of links.keys()) assert(words.some((w) => w.id === id))
    if (!allowImport) {
      assert.equal(refs.filter((s) => s.p).length, 2270)
      assert.equal(refs.filter((s) => s.p && s.b === 0).length, 480)
      assert.equal(refs.filter((s) => s.tag).length, 468)
      assert.equal(refs.filter((s) => s.tag.includes('词表')).length, 400)
      assert.equal(refs.filter((s) => s.tag.includes('写作')).length, 89)
      assert.equal(new Set(rows.filter((r) => r.refs.some((s) => s.tag)).map((r) => r.g)).size, 24)
      assert.equal(new Set(rows.map((r) => r.g)).size, 25)
      assert.equal(links.get('y1-l07-u01-04')?.forms[0], '물어요')
    } else assert.equal(refs.filter((s) => s.tag).length, 0)
    for (const r of rows) {
      assert.deepEqual(twelve(r.ko, r.pos, r.g), r.forms, r.ko)
      for (const i of slots.keys()) {
        const task = studyTasks.get(question(r, i))
        assert.ok(task && task.answer.length && check(task, r.forms[i]))
        assert.equal(check(task, 'xx'), false)
      }
    }
    for (const s of lines.values()) assert.ok(check(studyTasks.get(exampleKey(s)), s.ko))
    console.log(rows.length + ' distinct paradigms, ' + lines.size + ' examples')
  } finally {
    await vite.close()
  }
})
