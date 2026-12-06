import { test, expect } from '@playwright/test'

test('spoken languages appear in About and are absent from both Skills views', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#about')
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
      const list = page.locator('#about .spoken-language-list')
      await list.scrollIntoViewIfNeeded()
      await expect(list.locator('strong')).toHaveText(['English', 'Mandarin'])
      await expect(list.locator('span')).toHaveText(['Native / bilingual proficiency', 'Native / bilingual proficiency'])
      const bounds = await list.boundingBox()
      expect(bounds.x).toBeGreaterThanOrEqual(0)
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
      await page.screenshot({ path: `.local/about-languages-${width}.png` })
    for (const view of ['Network', 'List']) {
      await page.locator('#skills').getByRole('button', { name: view, exact: true }).click()
      await expect(page.locator('#skills')).not.toContainText('Spoken languages')
      await expect(page.locator('#skills .spoken-language-list')).toHaveCount(0)
    }
  }
})
