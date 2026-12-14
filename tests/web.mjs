import assert from 'node:assert/strict'
import { preview } from 'vite'
import { chromium, webkit, firefox } from 'playwright-core'
import { checkInk } from './draw.mjs'

const server = await preview({
  configFile: false,
  base: '/study/',
  build: { outDir: 'dist-web' },
  preview: { port: 0, host: '127.0.0.1', open: false },
})
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
try {
  for (const name of (process.env.WEB_BROWSERS || 'chromium').split(',')) {
    const type = { chromium, firefox, webkit }[name]
    const browser = await type.launch(
      name === 'chromium' ? { channel: process.env.CHROMIUM_CHANNEL || undefined } : {},
    )
    try {
      const p = await browser.newPage({ viewport: { width: 375, height: 812 } })
      p.setDefaultTimeout(12000)
      const chunks = [],
        files = [],
        errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('request', (r) => {
        if (r.url().endsWith('.js')) chunks.push(r.url())
        if (r.url().includes('/handwriting/')) files.push(r.url())
        if (/^https?:/.test(r.url()) && !r.url().startsWith(origin + '/study/')) errors.push(r.url())
      })
      await p.goto(origin + '/study/')
      const btn = (name) => p.getByRole('button', { name, exact: true }).first().click()
      await btn('记住了')
      assert(
        !chunks.some((u) => /\/(Families|Sounds|Listening|Today|Sentences|Shadow|Numbers)-/.test(u)),
        'secondary panel loaded on first card',
      )
      await p.getByLabel('切换册次').selectOption('6')
      await p.getByLabel('切换课次').selectOption('10')
      await p.waitForTimeout(180)
      await p.reload()
      await p.locator('.term h2').waitFor()
      assert.equal(await p.getByLabel('切换册次').inputValue(), '6')
      assert.equal(await p.getByLabel('切换课次').inputValue(), '10')
      await btn('专项训练')
      await btn('情景听力')
      await btn('中韩对照')
      assert(chunks.some((u) => u.includes('/Listening-')))
      assert(!chunks.some((u) => u.includes('/Families-')))
      assert((await p.locator('.line-zh').count()) >= 2)
      await btn('今日计划')
      assert.equal(await p.locator('.ring strong').innerText(), '1')
      await btn('单词学习')
      for (const width of [320, 375, 768, 1280]) {
        await p.setViewportSize({ width, height: 812 })
        assert(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          name + ' overflow ' + width,
        )
      }
      assert.equal(files.length, 0)
      if (name === 'chromium') {
        await p.setViewportSize({ width: 390, height: 840 })
        // Reload with the speech stub installed before Vue subscribes.
        await p.addInitScript(() => {
          const speech = new EventTarget()
          window.received = []
          window.voices = []
          speech.getVoices = () => window.voices
          speech.cancel = () => {}
          speech.speak = (u) => {
            window.received.push(u.voice?.lang)
            u.onend()
          }
          window.SpeechSynthesisUtterance = class {}
          Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: speech })
        })
        await p.reload()
        await btn('播放单词')
        await p.evaluate(() => {
          window.voices = [{ lang: 'ko-KR' }]
          speechSynthesis.dispatchEvent(new Event('voiceschanged'))
        })
        assert.deepEqual(await p.evaluate(() => window.received), ['ko-KR'])
        await p.evaluate(() => {
          window.voices = [{ lang: 'en-US' }]
          speechSynthesis.dispatchEvent(new Event('voiceschanged'))
        })
        await btn('播放单词')
        await p.locator('.toast:visible').filter({ hasText: '未找到韩语语音' }).waitFor()
        await p.evaluate(() =>
          Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined }),
        )
        await btn('播放单词')
        await p.locator('.toast:visible').filter({ hasText: '此浏览器不支持朗读' }).waitFor()
        await checkInk(p, files)
        assert(files.some((f) => f.endsWith('/ko.onnx')))
        assert(files.some((f) => f.endsWith('.wasm')))
      }
      assert.deepEqual(errors, [])
      console.log('PASS', name, 'web subtree, reload, listening, daily goal and mobile widths')
    } finally {
      await browser.close()
    }
  }
} finally {
  await server.close()
}
