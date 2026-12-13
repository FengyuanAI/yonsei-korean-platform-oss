import { mockSpeech } from './speech.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import words from '../data/vocabulary/book1.json' with { type: 'json' }
import { numberQuestions, native, chinese } from '../src/numbers.ts'
const qs = numberQuestions()
assert.equal(qs.length, new Set(qs.map((q) => q.id)).size)
for (const t of qs) assert(t.options.includes(t.answer) && new Set(t.options).size >= 4, t.id)
const b = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || undefined })
try {
  const p = await b.newPage()
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.context().setOffline(true)
  await mockSpeech(p)
  await p.goto(pathToFileURL('dist/index.html').href)
  const at = (s) => p.locator(s),
    btn = (name) => p.getByRole('button', { name, exact: true }).click()
  const jump = (n) => p.getByLabel('切换课次').selectOption(String(n))
  await btn('记住了')

  for (let i = 1; i <= 10; i++) {
    const ws = words.filter((w) => w.lesson === i)
    if (i !== 1) await jump(i)
    assert.equal(Number(await at('.progress progress').getAttribute('max')), ws.length)
    assert.equal(await at('.progress strong').innerText(), i === 1 ? '1' : '0')
    for (let j = 1; j <= 4; j++) {
      await p.getByLabel('切换单元').selectOption(String(j))
      const unit = ws.filter((w) => w.unit === j)
      assert.deepEqual(
        await at('.words button span').allTextContents(),
        unit.map((w) => w.ko),
      )
      assert.equal(await at('.term h2').textContent(), unit[0].ko)
      assert(await at('.sentence').count())
    }
    await btn('单元测验')

    const head = (await at('dialog .practice h2').textContent()).trim()
    assert(ws.some((w) => w.unit === 4 && w.ko === head))
    await btn('关闭')
    await btn('词形活用')
    assert((await at('.row').count()) >= 4)
    await btn('单词学习')
  }
  await jump(1)
  assert.equal(await at('.progress strong').innerText(), '1')
  assert.equal(await at('.term h2').textContent(), words.filter((w) => w.lesson === 1 && w.unit === 4)[0].ko)
  await jump(10)
  await btn('记住了')
  const selected = await at('.term h2').textContent()
  await p.reload()
  assert.equal(await at('.term h2').textContent(), selected)
  assert.equal(await p.getByLabel('切换课次').inputValue(), '10')
  await jump(1)
  assert.equal(await at('.term h2').textContent(), words.filter((w) => w.lesson === 1 && w.unit === 4)[0].ko)
  await jump(10)
  assert.equal(await at('.term h2').textContent(), selected)
  await btn('音变规则')
  assert(!/第\s*\d+\s*课|本课已掌握|延世韩国语 1/.test(await at('.heading').innerText()))
  await btn('数词练习')
  assert.equal(await at('.heading .progress').count(), 0)
  assert.equal(await at('.compare .row b').first().innerText(), '스물')
  await p.getByLabel('对照数字').fill('21')
  assert.deepEqual(await at('.compare .row b').allTextContents(), ['스물하나', '이십일', '스물한 개'])
  const target = native(Number(await at('.practice h2').innerText()))
  await btn('不会，查看答案')
  assert((await at('.feedback').innerText()).includes(target))
  await btn('数词错题 · 1')
  await at('.answers button')
    .filter({ hasText: new RegExp('^[ABCD]\\s*' + target + '$') })
    .first()
    .click()
  assert((await at('.feedback').innerText()).includes('回答正确'))
  await btn('查看结果')
  await btn('再来一组')
  await btn('汉字数词')
  await p.getByLabel('数词范围').selectOption('big')
  await btn('写韩语')
  const number = Number(await at('.practice h2').innerText())
  assert(number >= 100)
  await at('.practice input').fill(chinese(number))
  await btn('提交')
  assert((await at('.feedback').innerText()).includes('回答正确'))
  await btn('混合练习')
  await btn('听辨数字')
  await p.waitForFunction(() => window.spoken.some((line) => /[가-힣]/.test(line)))
  for (const g of ['数量与年龄', '韩元价格', '几点几分']) {
    await btn(g)
    await btn('选读音')
    assert.equal(await at('.answers button').count(), 4)
  }
  for (const width of [320, 375, 600, 800, 820, 1024, 1280]) {
    await p.setViewportSize({ width, height: 800 })
    for (const t of ['单词学习', '音变规则', '数词练习']) {
      await btn(t)
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), t + width)
    }
  }
  await btn('学习设置')
  p.once('dialog', (d) => d.accept())
  const old = {
    version: 1,
    current: words[5].id,
    stars: [words[3].id],
    results: {
      ['card:' + words[2].id]: { attempts: 1, correct: 1, streak: 1, due: 432000000, updated: 100 },
    },
    slow: false,
    hide: false,
  }
  await at('input[type=file]').setInputFiles({
    name: 'first.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(old)),
  })
  await at('dialog').waitFor({ state: 'hidden' })
  assert.equal(await at('.term h2').textContent(), words[5].ko)
  assert.equal(await at('.progress strong').innerText(), '1')
  assert.deepEqual(errors, [])
  console.log(
    'PASS 10 lessons, 40 units, 1064 cards, reload, isolation, phonology header, number drill modes, review, local speech, seven screen sizes',
  )
} finally {
  await b.close()
}
