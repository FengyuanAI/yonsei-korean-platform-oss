import { mockSpeech } from './speech.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import { lessonForms } from '../src/lessonForms.ts'
import { acceptedSpellings } from '../src/spellings.ts'
const read = (dir, b) => JSON.parse(fs.readFileSync('data/' + dir + '/book' + b + '.json', 'utf8'))

const art = new Set(),
  records = new Set()
for (const [b, word, answer] of [
  [2, 'KTX(케이티엑스)', '케이티엑스'],
  [3, '(돈이)들다', '들다'],
  [5, '관객/관중', '관중'],
  [6, '철인 3종 경기', '철인 삼종 경기'],
]) {
  const term = read('vocabulary', b).find((w) => w.ko === word)
  assert(acceptedSpellings(term).includes(answer), word)
}
const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || undefined })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 840 } })
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await p.context().setOffline(true)
  await mockSpeech(p)
  await p.goto(pathToFileURL('dist/index.html').href)
  const at = (s) => p.locator(s),
    btn = (name) => p.getByRole('button', { name, exact: true }).first().click()
  const book = p.getByLabel('切换册次'),
    lesson = p.getByLabel('切换课次'),
    unit = p.getByLabel('切换单元')
  const fits = async () =>
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      await at('h1').innerText(),
    )
  let total = 0,
    patterns = 0
  for (let b = 1; b <= 6; b++) {
    const data = read('vocabulary', b),
      gs = read('grammar', b)
    for (const item of [...data, ...gs]) {
      assert(!records.has(item.id))
      records.add(item.id)
      for (const ex of item.examples || []) assert(ex.ko.trim(), ex.ko)
      if (item.ko) {
        assert(item.ko.trim(), item.ko)
        const forms = lessonForms(item)
        if (item.ko === '푸르다')
          assert.deepEqual(
            forms.slice(0, 2).map((x) => x.surface),
            ['푸르러요', '푸르렀어요'],
          )
        for (const f of forms) assert(f.surface.trim(), f.surface)
      }
    }
    await book.selectOption(String(b))
    for (const c of read('lessons', b)) {
      const l = c.lesson
      await lesson.selectOption(String(l))
      assert((await at('h1').innerText()).includes(c.titleZh))
      assert.equal(await at('.progress progress').getAttribute('max'), String(c.wordCount))
      assert.equal(await at('.unit select option').count(), c.units.length)
      art.add(await at('.hero [data-scene]').evaluate((e) => e.innerHTML.replace(/<title>.*?<\/title>/g, '')))
      for (const u of c.units) {
        await unit.selectOption(String(u.unit))
        const words = data.filter((x) => x.lesson === l && x.unit === u.unit)
        assert.deepEqual(
          await at('.words button span').allTextContents(),
          words.map((x) => x.ko),
        )
        assert.equal(await at('.term h2').textContent(), words[0].ko)
        assert(await at('.sentence').count())
        await fits()
        total++
      }
      await btn('语法手册')
      const expected = gs.filter((g) => g.lesson === l)
      assert.equal(await book.inputValue(), String(b))
      assert.equal(await lesson.inputValue(), String(l))
      assert.equal(await at('.menu button').count(), expected.length)
      assert.equal(await at('.lesson h2').innerText(), expected[0].pattern)
      patterns += expected.length
      assert(await at('.grammar-heading button').isVisible())
      if (l === 10) {
        await btn('语法练习')
        assert.equal(await at('dialog .answers button').count(), 4)
        await btn('不会，查看答案')
        assert((await at('.feedback').innerText()).includes('加入错题'))
        await btn('关闭')
      }
      await btn('词形活用')
      assert((await at('.lesson .row').count()) >= 4)
      const term = await at('.lesson h2').innerText()
      assert(data.some((w) => w.lesson === l && term.startsWith(w.ko)))
      await btn('单词学习')
    }
    await btn('记住了')
    assert.equal(await at('.progress strong').innerText(), '1')
    console.log('Verified book', b)
  }
  assert.equal(art.size, 60)
  assert.equal(total, 220)
  assert.equal(patterns, 396)
  await btn('词形活用')
  await btn('关联语法')
  assert.equal(await book.inputValue(), '1')
  await btn('单词学习')
  assert.equal(await book.inputValue(), '6')
  await btn('播放单词')
  await p.waitForFunction(() => window.spoken.some((line) => /[가-힣]/.test(line)))
  await lesson.selectOption('3')
  await unit.selectOption('2')
  await btn('下一个')
  const saved = await at('.term h2').innerText()
  await book.selectOption('2')
  assert.equal(await lesson.inputValue(), '10')
  assert.equal(await unit.inputValue(), '5')
  await book.selectOption('6')
  assert.equal(await at('.term h2').innerText(), saved)
  await p.reload()
  assert.equal(await book.inputValue(), '6')
  assert.equal(await lesson.inputValue(), '3')
  assert.equal(await at('.term h2').innerText(), saved)
  await btn('学习设置')
  const download = p.waitForEvent('download')
  await btn('导出备份')
  const file = await download
  const backup = fs.readFileSync(await file.path())
  assert.equal(
    JSON.parse(backup).current,
    read('vocabulary', 6).filter((w) => w.lesson === 3 && w.unit === 2)[1].id,
  )
  await btn('关闭')
  await book.selectOption('1')
  await btn('学习设置')
  p.once('dialog', (d) => d.accept())
  await at('input[type=file]').setInputFiles({
    name: 'all.json',
    mimeType: 'application/json',
    buffer: backup,
  })
  await at('dialog').waitFor({ state: 'hidden' })
  assert.equal(await at('.term h2').innerText(), saved)
  await file.delete()
  for (const width of [320, 375, 600, 768, 820, 1024, 1366]) {
    await p.setViewportSize({ width, height: 800 })
    for (let b = 2; b <= 6; b++) {
      await book.selectOption(String(b))
      const longest = read('vocabulary', b).sort((x, y) => y.ko.length - x.ko.length)[0]
      await lesson.selectOption(String(longest.lesson))
      await unit.selectOption(String(longest.unit))
      await at('.words button').filter({ hasText: longest.ko }).first().click()
      await fits()
      assert(
        await p.evaluate(() => {
          const rect = (s) => document.querySelector(s).getBoundingClientRect()
          return (
            rect('.meaning').bottom < rect('.counter').top &&
            rect('.selectors .picker').right < rect('.progress').left
          )
        }),
        b + ' / ' + width,
      )
      await btn('语法手册')
      await fits()
      await btn('单词学习')
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS 60 lesson scenes, 220 units, 396 grammar entries, speech inputs, backup and cross-volume navigation',
  )
} finally {
  await browser.close()
}
