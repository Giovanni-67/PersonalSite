import { test, expect } from '@playwright/test'

test('layers are readable without interaction and retain optional 3D inspection', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#project/newton')
  await page.getByRole('button', { name: 'Learn more' }).click()
  const stage = page.locator('.architecture-stage')
  const cards = stage.locator('.architecture-plate')
  await expect(page.getByRole('button', { name: 'Read layers', exact: true })).toHaveAttribute('aria-pressed', 'true')
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const bounds = await cards.evaluateAll(elements => elements.map(element => {
      const rect = element.getBoundingClientRect()
      return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, clipped: element.scrollHeight > element.clientHeight, transform: getComputedStyle(element).transform }
    }))
    expect(bounds).toHaveLength(3)
    bounds.forEach((card, index) => {
      expect(card.transform).toBe('none')
      expect(card.clipped).toBe(false)
      expect(card.left).toBeGreaterThanOrEqual(0)
      expect(card.right).toBeLessThanOrEqual(width)
      if (index) expect(card.top).toBeGreaterThan(bounds[index - 1].bottom)
    })
    await page.screenshot({ path: `.local/architecture-readability-${width}.png` })
  }
  await cards.nth(1).click()
  await expect(page.locator('.layer-list button').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: '3D view', exact: true }).click()
  await expect(stage).toHaveAttribute('data-view', '3d')
  await expect(stage.getByText('Click to inspect')).toHaveCount(3)
  await page.getByRole('button', { name: 'Reset view' }).click()
  await page.getByRole('button', { name: 'Read layers', exact: true }).click()
  await page.getByRole('button', { name: 'Trace handwriting' }).click()
  await expect(page.locator('.example-flow li[data-reached="true"]')).toHaveCount(3)
})
