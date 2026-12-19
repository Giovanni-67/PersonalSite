import { chooseProject } from './controls'
import { test, expect } from '@playwright/test'

for (const width of [1440, 390]) {
  test(`work headings fit and keep the gallery position at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#work')
    const heading = page.locator('#work-title')
    await page.evaluate(() => document.fonts.ready)
    await expect.poll(() => page.locator('#work').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(1)
    const top = await page.locator('.work-wall').evaluate(el => el.getBoundingClientRect().top)
    for (const [index, title] of [[0, 'Entrepreneurial Experience'], [1, 'Projects'], [2, 'Professional Experience']]) {
      await chooseProject(page, index)
      await expect(heading).toHaveText(title)
      const size = await heading.evaluate(el => ({ height: el.getBoundingClientRect().height, lineHeight: parseFloat(getComputedStyle(el).lineHeight), right: el.getBoundingClientRect().right }))
      expect(size.height).toBeLessThanOrEqual(width === 390 ? size.lineHeight * 2.16 + 2 : size.lineHeight + 2)
      expect(await heading.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
      expect(size.right).toBeLessThanOrEqual(width)
      expect(Math.abs(await page.locator('.work-wall').evaluate(el => el.getBoundingClientRect().top) - top)).toBeLessThan(2)
    }
  })
}
