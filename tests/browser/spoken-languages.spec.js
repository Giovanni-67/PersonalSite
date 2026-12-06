import { test, expect } from '@playwright/test'

test('spoken languages have distinct readable entries in both skills views', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#skills')
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    for (const view of ['Network', 'List']) {
      await page.locator('#skills').getByRole('button', { name: view, exact: true }).click()
      const list = page.locator('.spoken-language-list')
      await list.scrollIntoViewIfNeeded()
      await expect(list.locator('strong')).toHaveText(['English', 'Mandarin'])
      await expect(list.locator('span')).toHaveText(['Native / bilingual proficiency', 'Native / bilingual proficiency'])
      const bounds = await list.boundingBox()
      expect(bounds.x).toBeGreaterThanOrEqual(0)
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
      if (view === 'List') await page.screenshot({ path: `.local/spoken-languages-${width}.png` })
    }
  }
})
