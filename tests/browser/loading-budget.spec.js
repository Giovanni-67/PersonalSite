import { test, expect } from '@playwright/test'

test('opening defers distant artwork and skipping avoids the encounter', async ({ page }) => {
  const requests = []
  page.on('request', request => requests.push(request.url()))
  await page.goto('/')
  await expect(page.locator('#top')).toHaveAttribute('data-state', 'intro')
  expect(requests.some(url => /academy|scholar-treasures|skills-lower-blossom|panorama-|scroll-scenes/.test(url))).toBe(false)
  await page.getByRole('link', { name: 'Skip to Work' }).press('Enter')
  await expect(page.locator('#work')).toBeFocused()
  await expect.poll(() => requests.some(url => url.includes('scroll-scenes.webp'))).toBe(true)
  expect(requests.some(url => url.includes('encounter-'))).toBe(false)
})

test('data saver waits for explicit playback at tablet width', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }))
  await page.goto('/')
  const hero = page.locator('#top')
  await expect(hero).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
  await expect(hero.locator('video')).not.toHaveAttribute('src')
  await page.keyboard.press('PageDown')
  await expect(hero).toHaveAttribute('data-state', 'playing')
  await expect(hero.locator('video')).toHaveAttribute('src', /desktop-lite\.mp4/)
})

test('mobile 3G uses the portrait film and reveals About after escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { effectiveType: '3g' } }))
  await page.goto('/')
  await expect(page.locator('#top')).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
  await page.keyboard.press('PageDown')
  await expect(page.locator('video')).toHaveAttribute('src', /portrait-lite\.mp4/)
  await expect(page.locator('#top')).toHaveAttribute('data-state', 'playing')
  await page.keyboard.press('Escape')
  await expect(page.locator('#about-heading')).toBeInViewport()
  await expect(page.locator('#about-heading').locator('..')).toHaveCSS('opacity', '1')
})
