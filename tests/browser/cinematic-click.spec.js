import { test, expect } from '@playwright/test'

// Keep CSS viewport dimensions while reducing software WebGL fill cost.
if (process.env.CI) test.use({ deviceScaleFactor: 0.5 })

test('startup is covered until the courtyard is ready and a click starts the encounter after a camera drag', async ({ page }) => {
  await page.goto('./')
  const hero = page.locator('.cinematic-video')
  await expect(hero).toHaveAttribute('data-state', 'intro')
  await expect(hero.locator('.courtyard-loading')).toBeVisible()
  await expect(hero).toHaveAttribute('data-scene-ready', 'true', { timeout: 30000 })
  await expect(hero.locator('.courtyard-loading')).toBeHidden()
  await expect(hero).toHaveAttribute('data-state', 'resting', { timeout: 20000 })
  await page.mouse.move(100, 200)
  await page.mouse.down()
  await page.mouse.move(175, 205)
  await page.mouse.up()
  await expect(hero).toHaveAttribute('data-state', 'resting')
  await expect(hero.locator('video')).toHaveJSProperty('paused', true)
  await hero.locator('.terrain-view').click({ position: { x: 80, y: 120 } })
  await expect(hero).toHaveAttribute('data-state', 'playing')
  const width = await hero.locator('video').evaluate(video => video.videoWidth)
  expect(width).toBeGreaterThanOrEqual(2560)
  const duration = await hero.locator('video').evaluate(video => video.duration)
  expect(duration).toBeCloseTo(745 / 60, 2)
})

test('an intro wheel burst cannot carry into rest, even while a key repeats', async ({ page }) => {
  await page.goto('./')
  const hero = page.locator('#top')
  await expect(hero).toHaveAttribute('data-state', 'intro')
  await page.keyboard.down('PageDown')
  // Dispatch the burst across the actual handoff. A timer can stall during
  // shader compilation and accidentally simulate a second gesture.
  await page.evaluate(() => {
    const wheel = () => document.body.dispatchEvent(
      new WheelEvent('wheel', { deltaY: 26, bubbles: true, cancelable: true })
    )
    const root = document.querySelector('#top')
    root.addEventListener('introduction-complete', wheel, { capture: true, once: true })
    root.addEventListener('cinematic-state', event => {
      if (event.detail.state === 'resting') wheel()
    })
    wheel()
  })
  try {
    await expect(hero).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
    await page.waitForTimeout(850)
    await page.keyboard.down('PageDown')
    await expect(hero).toHaveAttribute('data-state', 'resting')
    expect(await page.evaluate(() => scrollY)).toBe(0)
  } finally {
    await page.keyboard.up('PageDown')
  }
  await page.waitForTimeout(350)
  await page.mouse.wheel(0, 5)
  await page.mouse.wheel(0, 14)
  await expect(hero).toHaveAttribute('data-state', 'playing')
})

test('unavailable encounter preload goes straight to the About handoff', async ({ page }) => {
  await page.route('**/encounter-*.mp4*', route => route.abort())
  await page.goto('./')
  const hero = page.locator('#top')
  await expect(hero).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
  await page.waitForFunction(() => Boolean(document.querySelector('#top video').error))
  await page.keyboard.press('PageDown')
  await expect(page.locator('#about')).toBeInViewport({ timeout: 3000 })
  await expect(hero).toHaveAttribute('data-state', 'complete')
})
