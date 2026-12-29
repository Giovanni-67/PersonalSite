import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

test('a single tap holds the courtyard until the first encounter frame is presented', async ({ page }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    window.starts = 0
    HTMLMediaElement.prototype.play = function () {
      window.starts++
      return play.call(this)
    }
    HTMLVideoElement.prototype.requestVideoFrameCallback = callback => {
      window.present = callback
      return 1
    }
  })
  await page.goto('/')
  const hero = page.locator('#top')
  const film = hero.locator('video')
  await expect(hero).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
  // Simulate Safari dropping the WebGL layer while the film is still transparent.
  const canvas = hero.locator('.terrain-view')
  await canvas.evaluate(el => { el.style.opacity = '0' })
  async function checkBackdrop() {
    const image = await page.screenshot({ clip: { x: 0, y: 500, width: 390, height: 300 } })
    const spread = await page.evaluate(async base64 => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + base64
      await img.decode()
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.drawImage(img, 0, 0, 32, 32)
      const red = ctx.getImageData(0, 0, 32, 32).data.filter((_, i) => i % 4 === 0)
      return Math.max(...red) - Math.min(...red)
    }, image.toString('base64'))
    expect(spread).toBeGreaterThan(40)
  }
  await checkBackdrop()
  await page.touchscreen.tap(180, 420)
  await page.waitForFunction(() => document.querySelector('#top video').currentTime > .1)
  await page.touchscreen.tap(180, 420)
  expect(await page.evaluate(() => window.starts)).toBe(1)
  await expect(hero.locator('.terrain-view')).toBeVisible({ timeout: 1000 })
  await expect(film).toHaveCSS('opacity', '0')
  await checkBackdrop()
  await page.evaluate(() => window.present(performance.now(), { presentedFrames: 1 }))
  await expect(hero).toHaveAttribute('data-state', 'playing')
  await expect(film).toHaveCSS('opacity', '1')
})

test('Escape retires a pending frame before it can reveal the film', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLVideoElement.prototype.requestVideoFrameCallback = callback => {
      window.present = callback
      return 1
    }
  })
  await page.goto('/')
  const hero = page.locator('#top')
  await expect(hero).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
  await page.touchscreen.tap(180, 420)
  await page.waitForFunction(() => !!window.present)
  await page.evaluate(() => {
    const root = document.querySelector('#top')
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    window.present(performance.now(), { presentedFrames: 1 })
    window.retiredHero = root
  })
  await expect(page.locator('#about-heading')).toBeInViewport()
  expect(await page.evaluate(() => window.retiredHero.dataset.filmReady)).toBeUndefined()
})
