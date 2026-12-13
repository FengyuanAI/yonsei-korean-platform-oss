import { checkInk } from './draw.mjs'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || undefined })
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 840 } })
  const files = []
  p.on('console', (msg) => {
    if (['warning', 'error'].includes(msg.type())) console.log(msg.text().slice(0, 180))
  })
  p.on('pageerror', (e) => console.error(e.message.slice(0, 200)))
  p.on('request', (r) => {
    if (r.url().includes('handwriting') || r.url().startsWith('http')) files.push(decodeURI(r.url()))
  })
  await p.context().setOffline(true)
  await p.goto(pathToFileURL('dist/index.html').href)
  await checkInk(p, files)
  assert.equal(files.length, 1)
  assert(files[0].endsWith('handwriting/korean.js'))
} finally {
  await browser.close()
}
