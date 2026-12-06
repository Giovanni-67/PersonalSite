import { test, expect } from '@playwright/test'

for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
  test.describe(`skills at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test('shows only the skills list without clipping or an extra divider', async ({ page }) => {
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/#skills')
      await page.evaluate(() => document.fonts.ready)
      await expect(page).toHaveURL(/#skills$/)
      const section = page.locator('#skills')
      await expect.poll(() => section.evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
      await expect(section.getByRole('button')).toHaveCount(0)
      await expect(section.locator('.skill-map, .skill-filters, .skill-views')).toHaveCount(0)
      await expect(section).toContainText('System design')
      await expect(section).not.toContainText('Systems and networking')
      expect(await page.locator('#contact').evaluate(element => getComputedStyle(element, '::before').content)).toBe('none')
      await expect(section.locator('h3')).toHaveText([
        'Programming & web languages', 'Frameworks & technologies',
        'Tools & environments', 'Areas of interest',
      ])
      await expect(section).not.toContainText(/Concepts explored|Currently expanding|Binary trees|TCP sockets|Multithreading|race conditions/i)
      await expect(section.locator('.spoken-language-list')).toHaveCount(0)

      for (const group of await section.locator('.skill-inventory__row').all()) {
        await group.scrollIntoViewIfNeeded()
        await expect(group).toHaveCSS('opacity', '1')
        await expect(group).toHaveCSS('transform', 'none')
        await expect(group.locator('h3')).toBeInViewport()
        await expect(group.locator('p, .spoken-language-list')).toBeInViewport()
        const box = await group.boundingBox()
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await section.scrollIntoViewIfNeeded()
      await page.screenshot({ path: `.local/skills-list-${viewport.width}.png` })
      expect(errors).toEqual([])
    })
  })
}
