import { test, expect } from '@playwright/test'

const titles = ['Newton — AI Study Companion', 'Exam Registration System', 'Minecraft Server Development', 'SLO Opportunities', 'Rewind', 'Redis-like Network Service']

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.site-loader')).toBeHidden()
  await expect(page.locator('#work h3')).toHaveText(titles)
  await expect(page.locator('#work').getByText(/^\d{2}$/)).toHaveCount(0)
})

for (const scenario of [
  { name: 'mobile', width: 375, height: 812, reducedMotion: 'no-preference' },
  { name: 'short desktop', width: 1280, height: 650, reducedMotion: 'no-preference' },
  { name: 'reduced motion', width: 1280, height: 800, reducedMotion: 'reduce' },
]) {
  test.describe(`${scenario.name} initial project layout`, () => {
  test.use({ viewport: { width: scenario.width, height: scenario.height }, reducedMotion: scenario.reducedMotion })
  test(`${scenario.name}: all projects remain readable without pinning`, async ({ page }) => {
    await expect(page.locator('.pin-spacer')).toHaveCount(0)
    await expect(page.locator('#work')).not.toHaveCSS('position', 'fixed')
    for (const title of titles) {
      const panel = page.getByRole('article', { name: title, exact: true })
      await panel.getByRole('heading').scrollIntoViewIfNeeded()
      await expect(panel.getByRole('heading')).toBeInViewport()
      const box = await panel.boundingBox()
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(scenario.width + 1)
      await panel.getByRole('button').click()
      const dialog=page.getByRole('dialog')
      const lastDetail = dialog.locator('li').last()
      await lastDetail.scrollIntoViewIfNeeded()
      await expect(lastDetail).toBeInViewport()
      await dialog.getByRole('button').click()
      await expect(dialog).toHaveCount(0)
    }
    await page.screenshot({ path: `${test.info().outputDir}/work-${scenario.name.replaceAll(' ', '-')}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
  })
}
