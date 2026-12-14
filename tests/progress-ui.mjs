import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || undefined })
const p = await browser.newPage({ acceptDownloads: true })
const button = (name) => p.getByRole('button', { name, exact: true }).first()
const download = async (name) => {
  const file = p.waitForEvent('download')
  await button(name).click()
  return JSON.parse(await readFile(await (await file).path(), 'utf8'))
}
const grade = (count) =>
  p.evaluate((count) => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '记住了')
    for (let i = 0; i < count; i++) btn.click()
  }, count)
try {
  p.setDefaultTimeout(8000)
  await p.context().setOffline(true)
  await p.addInitScript(() => {
    window.writes = 0
    const put = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, val) {
      if (key === 'korean-study-room-open-v1') window.writes++
      return put.call(this, key, val)
    }
  })
  await p.goto(pathToFileURL('dist/index.html').href)
  await button('记住了').waitFor()
  await grade(20)
  await p.waitForFunction(() => window.writes === 1)
  await grade(1)
  await p.reload()
  await button('学习设置').click()
  const old = await download('导出备份')
  assert.equal(
    Object.values(old.results).reduce((n, x) => n + x.attempts, 0),
    21,
  )
  const incoming = {
    ...old,
    current: 'retired',
    stars: ['retired'],
    results: { ...old.results, 'card:retired': Object.values(old.results)[0] },
  }
  let notice = ''
  p.once('dialog', async (d) => {
    notice = d.message()
    await d.accept()
  })
  await p
    .locator('input[type=file]')
    .setInputFiles({
      name: 'old.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(incoming)),
    })
  await p.locator('dialog').waitFor({ state: 'hidden' })
  assert.match(notice, /跳过 3 条/)
  await button('学习设置').click()
  assert.deepEqual(await download('导出替换前副本'), old)
  const repaired = await download('导出备份')
  assert.deepEqual(repaired.days, old.days)
  assert.deepEqual(repaired.results, old.results)
  assert.deepEqual(repaired.stars, [])
  assert.notEqual(repaired.current, 'retired')
  await p.locator('dialog .exit').click()
  await p.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error('quota')
    }
    IDBObjectStore.prototype.put = () => {
      throw Error('disabled')
    }
  })
  await grade(1)
  await p.locator('.toast').filter({ hasText: '无法保存' }).waitFor()
  console.log('PASS batched writes, immediate reload, migrated progress, previous copy and full storage')
} finally {
  await browser.close()
}
