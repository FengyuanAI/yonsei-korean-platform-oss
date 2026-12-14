import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { copyFile, mkdtemp, rm, rmdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

const browser = await chromium.launch({ channel: process.env.CHROMIUM_CHANNEL || undefined })
const copy = await mkdtemp(join(tmpdir(), 'korean-entry-'))
try {
  const page = await browser.newPage()
  await page.context().setOffline(true)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('request', (r) => {
    if (r.url().startsWith('http') || r.url().endsWith('/main.ts')) errors.push(r.url())
  })
  const root = pathToFileURL('index.html').href
  const built = pathToFileURL('dist/index.html').href
  await page.goto(root, { waitUntil: 'commit' })
  await page.locator('.term h2').waitFor({ timeout: 6000 })
  assert.equal(page.url(), built)
  assert.deepEqual(errors, [])
  await page.getByLabel('切换册次').selectOption('6')
  await page.reload()
  await page.locator('.term h2').waitFor({ timeout: 6000 })
  assert.equal(await page.getByLabel('切换册次').inputValue(), '6')
  // A desktop ZIP can be unpacked under any name, outside a folder named dist.
  const target = join(copy, 'index.html')
  await copyFile('dist/index.html', target)
  await page.goto(pathToFileURL(target).href, { waitUntil: 'commit' })
  await page.locator('.term h2').waitFor({ timeout: 6000 })
  assert.equal(page.url(), pathToFileURL(target).href)
  await copyFile('index.html', target)
  await page.reload()
  await page.getByText('npm run build', { exact: true }).waitFor({ timeout: 3000 })
  console.log(
    'PASS root double-click, offline course, reload, portable build and unbuilt source instructions',
  )
} finally {
  await browser.close()
  await rm(join(copy, 'index.html'), { force: true })
  await rmdir(copy)
}
