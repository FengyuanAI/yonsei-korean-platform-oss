import assert from 'node:assert/strict'
export async function checkInk(p, files) {
  const btn = (name) => p.getByRole('button', { name, exact: true }).first().click()
  await btn('默写')
  await btn('韩语手写')
  const canvas = p.locator('canvas[aria-label=韩语手写区]')
  const r = await canvas.boundingBox()
  const line = async (points) => {
    for (const [i, [x, y]] of points.entries()) {
      await p.mouse.move(r.x + x, r.y + y, { steps: 4 })
      if (!i) await p.mouse.down()
    }
    await p.mouse.up()
  }
  await line([
    [80, 45],
    [127, 45],
    [121, 79],
    [99, 110],
    [73, 120],
  ])
  await line([
    [155, 28],
    [155, 140],
  ])
  await line([
    [155, 75],
    [186, 75],
  ])
  assert.equal(files.length, 0)
  await btn('识别并填入')
  await p.waitForFunction(
    () => !document.querySelector('.ink small').textContent.includes('正在'),
    undefined,
    { timeout: 65000 },
  )
  console.log(await p.locator('.ink small').innerText())
  const value = await p.locator('dialog form input').inputValue()
  assert.match(value, /[가-힣]/)
  await btn('提交')
  assert(await p.locator('dialog .feedback').isVisible())
}
