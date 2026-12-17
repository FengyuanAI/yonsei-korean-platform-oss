import { mockSpeech } from './speech.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'
import { contexts, clean } from '../src/examples.ts'
import { conjugate } from '../src/engines/index.ts'
const records = JSON.parse(fs.readFileSync('data/vocabulary/book1.json')).filter((w) => w.lesson === 1)
for (const w of records) {
  assert(contexts.get(clean(w.ko))?.ko, w.ko)
  for (const c of conjugate(w)) assert(c.surface.trim())
}
const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || undefined, headless: true })
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 }, acceptDownloads: true })
  p.setDefaultTimeout(4000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await p.context().setOffline(true)
  const at = (s) => p.locator(s),
    click = (s) => at(s).first().click(),
    txt = (s) => at(s).first().innerText()
  const button = (name) => p.getByRole('button', { name, exact: true }).first().click()
  const close = () => button('关闭')
  await mockSpeech(p)
  await p.goto(pathToFileURL('dist/index.html').href)
  assert.equal(await txt('.term h2'), '안녕하십니까')
  await button('播放单词')
  await p.waitForFunction(() => window.spoken.some((line) => /[가-힣]/.test(line)))
  await click('.pron')
  assert((await txt('dialog')).includes('鼻音'))
  await close()
  await button('收藏词卡')
  await button('再练一次')
  assert.equal(await txt('.review b'), '1')
  await click('.review')
  await button('全部重练')
  await at('.answers button').filter({ hasText: '你好' }).click()
  await button('查看结果')
  await button('回到课程')
  assert.equal(await txt('.review b'), '0')
  await button('记住了')
  await p.reload()
  assert.equal(await txt('.term h2'), '저')
  assert.equal(await txt('.progress strong'), '2')
  await button('只看收藏')
  assert.equal(await at('.words button').count(), 1)
  await button('只看收藏')
  await button('学习设置')
  const download = p.waitForEvent('download')
  await button('导出备份')
  const file = await (await download).path()
  await close()
  await button('下一个')
  await button('学习设置')
  const imported = JSON.parse(fs.readFileSync(file))
  const upload = (record) =>
    at('input[type=file]').setInputFiles({
      name: 'sample.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(record)),
    })
  await upload({ ...imported, results: { invalid: {} } })
  await p.getByText('备份格式无效，已保留原记录', { exact: true }).waitFor()
  assert.notEqual(await txt('.term h2'), '저')
  imported.results['lab:listening:listen:l1-p5-1'] = Object.values(imported.results)[0]
  let notice = ''
  p.once('dialog', async (d) => {
    notice = d.message()
    await d.accept()
  })
  await upload(imported)
  await at('dialog').waitFor({ state: 'hidden' })
  assert.match(notice, /跳过 1 条旧听力题记录/)
  assert.equal(await txt('.term h2'), '저')
  await button('默写')
  await at('form input').fill('wrong')
  await button('提交')
  await click('dialog .exit')
  await click('.review')
  await button('全部重练')
  const correct = (await txt('.practice h2')).trim()
  await at('form input').fill(records.find((w) => w.zh === correct).ko)
  await button('提交')
  await button('查看结果')
  await button('回到课程')
  assert.equal(await txt('.review b'), '0')
  await at('.search input').fill('먹다')
  await click('.words button')
  await button('查看活用')
  assert((await txt('.lesson')).includes('먹었어요'))
  assert((await txt('.lesson')).includes('멍는'))
  await at('.row').filter({ has: p.getByText('먹는', { exact: true }) }).locator('.pron').click()
  await button('查看规则')
  assert((await txt('.lesson')).includes('鼻音化'))
  await button('音变练习')
  await click('.answers button')
  await close()
  await button('语法手册')
  await at('.picker select').selectOption('5')
  assert((await txt('.eyebrow')).includes('5'))
  await at('.picker select').selectOption('1')
  await button('语法练习')
  await click('.answers button')
  await close()
  await button('词形活用')
  await button('活用练习')
  await click('.answers button')
  await close()
  await button('单词学习')
  await button('听写')
  await at('form input').fill('test')
  await button('提交')
  await close()
  await button('单元测验')
  await click('.answers button')
  await close()
  for (const width of [320, 390, 768, 820, 1024, 1366]) {
    await p.setViewportSize({ width, height: 844 })
    for (const title of ['语法手册', '音变规则', '词形活用', '单词学习']) {
      await button(title)
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), title + width)
    }
    await at('.unit select').selectOption('1')
    if (width === 320 || width === 820) {
      for (let i = 0; i < 65; i++) {
        const result = await p.evaluate(() => {
          const box = (s) => document.querySelector(s).getBoundingClientRect()
          return (
            box('.meaning').bottom <= box('.counter').top + 1 &&
            box('.term .speak').right < box('.hero').right
          )
        })
        assert(result, (await txt('.term h2')) + width)
        await button('下一个')
      }
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS offline Chromium, speech dispatch, cards, 4 practice modes, dictation, review, backup, navigation, mobile widths and 65 card boundaries',
  )
} finally {
  await browser.close()
}
