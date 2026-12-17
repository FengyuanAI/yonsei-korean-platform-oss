import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || undefined })
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 880 } })
  p.setDefaultTimeout(5500)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  await p.context().setOffline(true)
  const built = pathToFileURL('dist/index.html').href
  const sel = (s) => p.locator(s).first()
  const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
  const tab = async (name) => {
    await p.locator('.atlas-tabs').getByRole('button', { name, exact: true }).click()
    await sel('.atlas').waitFor()
  }
  const text = (s) => sel(s).innerText()
  const find = (s) => p.getByLabel('变形手册搜索').fill(s)
  const width = async () =>
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'overflow on ' + (await text('.atlas-tabs')),
    )
  await p.goto(built)
  await click('词形活用')
  assert((await p.locator('.lesson .row').count()) >= 12)
  await tab('全库速查')
  await click('仅新增')
  assert.match(await text('.tools-row strong'), /0 个其他教材词条/)
  await click('重置')
  await find('옷을 입어요')
  assert.equal(await text('.sheet h2'), '옷을 입다')
  assert.equal(await p.locator('.grid12 .cell').count(), 12)
  await click('遮盖自测')
  assert.equal(await p.locator('.cell .reveal').count(), 12)
  await sel('.cell .reveal').click()
  assert.equal(await text('.cell b'), '옷을 입어요')
  await sel('.cell .read').click()
  await click('关闭')
  await click('十二格默写')
  await click('不会，查看答案')
  assert.match(await text('.feedback'), /已加入错题本/)
  const answer = (await text('.feedback b')).split(' · ')[1]
  await click('关闭')
  await p.reload()
  await sel('.term h2').waitFor()
  assert.equal(await text('.review b'), '1')
  await sel('.review').click()
  await click('全部重练')
  await sel('dialog input[type=text]').fill(answer)
  await click('提交')
  assert.match(await text('.feedback'), /回答正确/)
  await click('关闭')
  assert.equal(await text('.review b'), '0')
  await click('词形活用')
  await tab('易错对照')
  assert.match(await text('.compare'), /물어요/)
  assert.match(await text('.compare'), /묻어요/)
  await tab('按规律')
  assert.equal(await p.locator('.classify button').count(), 25)
  await sel('.classify button').click()
  assert.match(await text('.meta'), /ㄷ 不规则/)
  await tab('TOPIK 重点')
  if (existsSync('data/form-lemmas.json')) {
    assert.match(await text('.notice'), /载入个人资料包/)
    if (process.env.FORM_BANK) {
      await sel('.load input').setInputFiles(process.env.FORM_BANK)
      await p.getByText(/已载入本机资料/).waitFor()
      await sel('.load input').setInputFiles(process.env.FORM_BANK)
      await p.getByText(/已载入本机资料/).waitFor()
      await sel('.load input').setInputFiles({
        name: 'invalid.json',
        mimeType: 'application/json',
        buffer: Buffer.from('{}'),
      })
      await p.getByText(/未能导入/).waitFor()
      await p.reload()
      await click('词形活用')
      await tab('TOPIK 重点')
    }
  }
  if (!existsSync('data/form-lemmas.json') || process.env.FORM_BANK) {
    assert.match(await text('.notice'), /468 条来源记录 · 24 类/)
    await p.getByLabel('重点来源').selectOption('53')
    assert.match(await text('.sheet details'), /53 /)
    await click('重置')
    await find('듣다')
    assert.match(await text('.sheet details'), /活2/)
    await tab('综合补充')
    assert.match(await text('.notice'), /480/)
  }
  for (const w of [1366, 390, 320]) {
    await p.setViewportSize({ width: w, height: 844 })
    for (const name of [
      '全库速查',
      '按规律',
      'TOPIK 重点',
      '综合补充',
      '词组与短语',
      '易错对照',
      '例句与搭配',
      'TOPIK 写作',
    ]) {
      await tab(name)
      await width()
    }
  }
  await p.getByRole('button', { name: /53 · 图表/ }).click()
  await click('补句')
  assert.match(await text('dialog .practice b'), /TOPIK 53/)
  await click('不会，查看答案')
  assert.match(await text('.feedback'), /했다/)
  await click('关闭')
  await click('专项训练')
  await click('TOPIK 写作')
  await sel('.atlas .sample').waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS twelve forms, offline, phrase, sound, recall, retry, reload, TOPIK, mobile')
} finally {
  await browser.close()
}
