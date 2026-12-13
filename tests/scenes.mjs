import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'

const grammarData = JSON.parse(fs.readFileSync('data/grammar/book1.json', 'utf8'))
const lessonsData = JSON.parse(fs.readFileSync('data/lessons/book1.json', 'utf8'))

const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || undefined, headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(`Unexpected network request: ${r.url()}`)
  })
  await page.context().setOffline(true)

  const button = (name) => page.getByRole('button', { name, exact: true }).first().click()
  await page.goto(pathToFileURL('dist/index.html').href)

  // 1. Verify 语法手册 uses the single unified top .picker select (no duplicate sidebar dropdown)
  await button('语法手册')
  const visibleSelectCount = await page.evaluate(() => {
    return [...document.querySelectorAll('select:not([aria-label=切换册次])')].filter((el) => {
      const style = getComputedStyle(el)
      const rect = el.getBoundingClientRect()
      return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0
    }).length
  })
  assert.equal(visibleSelectCount, 1, '语法手册页应仅保留顶部唯一的课次下拉选择器')

  const pickerCount = await page.locator('.picker select').count()
  assert.equal(pickerCount, 1, '语法手册页顶部应存在 .picker select')

  const pickerOptions = await page
    .locator('.picker select option')
    .evaluateAll((opts) => opts.map((o) => o.value))
  assert.deepEqual(
    pickerOptions,
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    '顶部切课器应包含第 1 到 10 课',
  )

  for (const lesson of [1, 5, 10]) {
    await page.locator('.picker select').selectOption(String(lesson))
    assert.equal(await page.locator('.picker select').inputValue(), String(lesson))
    const expectedFirst = grammarData.find((g) => g.lesson === lesson)
    assert.ok(expectedFirst, `Missing grammar data for lesson ${lesson}`)
    const bodyText = await page.locator('main').innerText()
    assert.ok(
      bodyText.includes(expectedFirst.pattern),
      `切换到第 ${lesson} 课后，语法页应显示该课语法 ${expectedFirst.pattern}`,
    )
  }

  // 2. Verify 单词学习 hero illustrations differ across all 10 lessons (data-scene = "1".."10")
  await button('单词学习')
  assert.equal(await page.locator('.picker select').inputValue(), '10', '手动切课应同步单词页')
  await button('词形活用')
  assert.equal(await page.locator('.picker select').inputValue(), '10', '手动切课应同步活用页')
  await page.locator('.picker select').selectOption('1')
  await button('关联语法')
  assert.notEqual(await page.locator('.picker select').inputValue(), '1', '关联语法应显示对应课次')
  await button('单词学习')
  assert.equal(await page.locator('.picker select').inputValue(), '1', '跨课查阅时保留原词卡课次')
  const sceneSignatures = new Map()

  for (let lesson = 1; lesson <= 10; lesson++) {
    await page.locator('.picker select').selectOption(String(lesson))
    const sceneEl = page.locator('.hero [data-scene]').first()
    await sceneEl.waitFor({ state: 'visible' })

    const attr = await sceneEl.getAttribute('data-scene')
    assert.equal(attr, String(lesson), `第 ${lesson} 课的 [data-scene] 应为 "${lesson}"，实际为 "${attr}"`)

    const info = await page.evaluate(() => {
      const hero = document.querySelector('.hero')
      const scene = document.querySelector('.hero [data-scene]')
      const svg =
        scene?.tagName?.toLowerCase() === 'svg' ? scene : scene?.querySelector('svg') || scene?.closest('svg')
      const rect = (svg || scene)?.getBoundingClientRect()
      const heroRect = hero?.getBoundingClientRect()
      const sig = (scene || svg)?.outerHTML?.replace(/\s+/g, ' ').trim() || ''
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 1
      return {
        hasSvg: Boolean(svg),
        width: rect?.width || 0,
        height: rect?.height || 0,
        heroWidth: heroRect?.width || 0,
        sig,
        overflow,
      }
    })

    assert.ok(info.hasSvg, `第 ${lesson} 课插图应包含 SVG 元素`)
    assert.ok(
      info.width > 100 && info.height > 80,
      `第 ${lesson} 课插图尺寸异常: ${info.width}x${info.height}`,
    )
    assert.ok(!info.overflow, `第 ${lesson} 课桌面端出现横向溢出`)

    const lessonMeta = lessonsData.find((l) => l.lesson === lesson)
    if (lessonMeta) {
      const heading = await page.locator('main').innerText()
      assert.ok(heading.includes(lessonMeta.titleZh), `第 ${lesson} 课应显示课名 ${lessonMeta.titleZh}`)
    }

    // Strip data-scene attribute itself when checking actual visual artwork uniqueness
    const artworkSig = info.sig.replace(/data-scene="[^"]*"/g, '')
    sceneSignatures.set(lesson, artworkSig)
  }

  const uniqueArtworks = new Set(sceneSignatures.values())
  assert.equal(uniqueArtworks.size, 10, `10 课插图应各不相同，实际仅有 ${uniqueArtworks.size} 种不重复插图`)

  // 3. Mobile viewport spot-check on grammar switcher & lesson scenes
  await page.setViewportSize({ width: 390, height: 844 })
  await button('语法手册')
  assert.equal(await page.locator('.picker select').count(), 1)
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
    '移动端语法页不应横向溢出',
  )

  await button('单词学习')
  for (let lesson = 1; lesson <= 10; lesson++) {
    await page.locator('.picker select').selectOption(String(lesson))
    assert.equal(await page.locator('.hero [data-scene]').first().getAttribute('data-scene'), String(lesson))
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      `移动端第 ${lesson} 课不应横向溢出`,
    )
  }

  assert.deepEqual(errors, [], `运行期出现错误或外网请求: ${errors.join('; ')}`)
  console.log(
    'PASS scenes & unified grammar picker: 1 unified selector on 语法手册, 10 distinct lesson scenes (1-10), offline & mobile verified',
  )
} finally {
  await browser.close()
}
