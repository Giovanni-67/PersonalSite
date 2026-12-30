import { test, expect } from '@playwright/test'

const painting = lake => lake.evaluate(canvas => canvas.toDataURL())
const pixel = (lake, x=.3, y=.5) => lake.evaluate((canvas, [x,y]) =>
  Array.from(canvas.getContext('2d').getImageData(Math.floor(canvas.width*x),Math.floor(canvas.height*y),1,1).data), [x,y])

async function readyLake(page) {
  await page.goto('/#contact')
  const lake = page.locator('canvas.lake')
  await expect.poll(async () => (await pixel(lake,.5,.5))[3],{timeout:15000}).toBeGreaterThan(0)
  expect((await pixel(lake))[3]).toBe(255)
  await page.mouse.move(0, 0)
  return lake
}

async function waterPointer(page,lake) {
  const r = await lake.boundingBox()
  await page.mouse.move(r.x+r.width*.9,r.y+r.height*.61)
  await page.mouse.move(r.x+r.width*.9,r.y+r.height*.835)
}

async function losePixels(lake) {
  await lake.evaluate(canvas => canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height))
  expect((await pixel(lake))[3]).toBe(0)
}

for (const event of ['pageshow','visibilitychange','contextrestored']) {
  test(`the lake rebuilds its entire painting after backing pixels are lost: ${event}`, async ({page}) => {
    const lake = await readyLake(page)
    const base = await painting(lake)
    // Establish a real pointer-driven dirty patch before simulated backing loss.
    await waterPointer(page,lake)
    await expect.poll(() => painting(lake)).not.toBe(base)
    await losePixels(lake)
    if (event === 'contextrestored') {
      await lake.evaluate(canvas => canvas.dispatchEvent(new Event('contextlost',{cancelable:true})))
      await lake.evaluate(canvas => canvas.dispatchEvent(new Event('contextrestored')))
    } else if (event === 'pageshow') {
      await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
    } else {
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    }
    // Do not resize or reload. The upper sky is beyond a water ripple's dirty patch.
    await expect.poll(async () => (await pixel(lake))[3],{timeout:3000}).toBe(255)
    await expect.poll(() => painting(lake),{timeout:4000}).toBe(base)
    await waterPointer(page,lake)
    await expect.poll(() => painting(lake)).not.toBe(base)
    await expect.poll(() => painting(lake)).toBe(base)
  })
}

test('normal back and forward navigation keeps the Contact lake and links', async ({page}) => {
  await page.goto('/#about')
  await page.getByRole('radio',{name:'Contact',exact:true}).click()
  const lake = page.locator('canvas.lake')
  await expect.poll(async () => (await pixel(lake))[3],{timeout:15000}).toBe(255)
  const base = await painting(lake)
  await page.goBack()
  await expect(page).toHaveURL(/#about$/)
  await page.goForward()
  await expect(page).toHaveURL(/#contact$/)
  await expect.poll(() => painting(lake)).toBe(base)
  await expect(page.locator('#contact').getByRole('link')).toHaveCount(3)
  await waterPointer(page,lake)
  await expect.poll(() => painting(lake)).not.toBe(base)
  await expect.poll(() => painting(lake)).toBe(base)
})
