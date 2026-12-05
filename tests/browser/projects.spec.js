import { test, expect } from '@playwright/test'

const titles = ['Newton — AI Study Companion', 'Exam Registration System', 'Minecraft Server Development', 'SLO Opportunities', 'Rewind', 'Redis-like Network Service']

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.site-loader')).toBeHidden()
  await expect(page.locator('#work option')).toHaveText(titles)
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
      await page.getByLabel('Select a project').selectOption({label: title})
      const heading = page.locator('#work h3')
      await expect(heading).toHaveText(title)
      await heading.scrollIntoViewIfNeeded()
      await expect(heading).toBeInViewport()
      await page.getByRole('link', {name:'Explore project'}).click()
      const dialog=page.getByRole('dialog')
      const lastDetail = dialog.locator('li').last()
      await lastDetail.scrollIntoViewIfNeeded()
      await expect(lastDetail).toBeInViewport()
      await dialog.getByRole('button', {name:'Back to projects'}).click()
      await expect(dialog).toHaveCount(0)
    }
    await page.screenshot({ path: `${test.info().outputDir}/work-${scenario.name.replaceAll(' ', '-')}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
  })
}
