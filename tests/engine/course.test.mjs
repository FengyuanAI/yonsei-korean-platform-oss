import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createHash } from 'node:crypto'

test('lazy tasks preserve the ordered IDs, grading fields, options and forms of the original six books', async () => {
  const vite = await createServer({
    configFile: false,
    server: { middlewareMode: true, watch: null, hmr: false },
    appType: 'custom',
    optimizeDeps: { noDiscovery: true },
  })
  try {
    const { tasks, forms, verbs } = await vite.ssrLoadModule('/src/course.ts')
    const hash = createHash('sha256')
    for (const id of tasks.keys()) {
      const task = tasks.get(id)
      assert.ok(task && task.id === id)
      assert.equal(task, tasks.get(id))
      hash.update(JSON.stringify(task))
    }
    for (const word of verbs) hash.update(JSON.stringify(forms.get(word.id)))
    assert.equal(hash.digest('hex'), 'f1be6aacfd0ba6e806b688c9edbef956bd822eef4ececc957d8a6b88021b85aa')
  } finally {
    await vite.close()
  }
})
