import { test, expect } from '@playwright/test'

test('work headings remain single-line and keep the gallery position', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#work')
    const heading = page.locator('#work-title')
    const chooser = page.locator('.project-chooser select')
    const top = await page.locator('.work-wall').evaluate(el => el.getBoundingClientRect().top)
    for (const [index, title] of [[0, 'Entrepreneurial Experience'], [1, 'Projects'], [2, 'Professional Experience']]) {
      await chooser.selectOption(String(index))
      await expect(heading).toHaveText(title)
      const size = await heading.evaluate(el => ({ height: el.getBoundingClientRect().height, lineHeight: parseFloat(getComputedStyle(el).lineHeight), right: el.getBoundingClientRect().right }))
      expect(size.height).toBeLessThanOrEqual(size.lineHeight + 2)
      expect(size.right).toBeLessThanOrEqual(width)
      expect(Math.abs(await page.locator('.work-wall').evaluate(el => el.getBoundingClientRect().top) - top)).toBeLessThan(2)
    }
  }
})
