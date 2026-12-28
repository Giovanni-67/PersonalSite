import { chooseProject } from './controls'
import { test, expect } from '@playwright/test'

const titles = ['Newton — AI Study Companion', 'Exam Registration System', 'WindPvP — Minecraft Server Development', 'SLO Opportunities', 'Rewind', 'Redis-Inspired Network Service']

test.beforeEach(async ({ page }) => {
  await page.goto('/#work')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.site-loader')).toBeHidden()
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
      expect(await chooseProject(page, titles.indexOf(title))).toBe(title)
      const heading = page.locator('#work .work-selected h3')
      await expect(heading).toHaveText(title)
      await expect(page.getByRole('link',{name:/^Click to view .+/})).toBeInViewport()
      await page.getByRole('link', {name:/^Click to view .+/}).click()
      const dialog=page.getByRole('dialog')
      const lastDetail = dialog.locator('li').last()
      await lastDetail.scrollIntoViewIfNeeded()
      await expect(lastDetail).toBeInViewport()
      await dialog.getByRole('button', {name:'Back To Projects'}).click()
      await expect(dialog).toHaveCount(0)
    }
    await page.screenshot({ path: `${test.info().outputDir}/work-${scenario.name.replaceAll(' ', '-')}.png` })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
  })
}
