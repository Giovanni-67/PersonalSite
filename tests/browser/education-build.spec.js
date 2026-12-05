import { test, expect } from '@playwright/test'

test.use({ reducedMotion: 'no-preference' })

test('education finishes building after scrolling through and past the section', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await page.locator('#education').evaluate(element => element.scrollIntoView({ behavior: 'instant' }))
  const construction = page.locator('.academic__construction')
  await expect(construction).toHaveCount(1)
  await page.evaluate(() => scrollBy({ top: innerHeight * .75, behavior: 'instant' }))
  await page.waitForTimeout(150)
  await expect(construction).toHaveCount(1)
  await page.locator('#contact').evaluate(element => element.scrollIntoView({ behavior: 'instant' }))
  await page.waitForTimeout(150)
  await expect(construction).toHaveCount(1)
  await expect(construction).toHaveCount(0, { timeout: 5000 })
  await expect(page.locator('#education-heading')).toHaveCSS('clip-path', 'none')
})

test('direct education navigation plays the build', async ({ page }) => {
  await page.goto('/#education')
  await expect(page.locator('.academic__construction')).toHaveCount(1)
})

test('reduced motion shows education immediately', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#education')
  await expect(page.locator('#education-heading')).toBeVisible()
  await expect(page.locator('.academic__construction')).toHaveCount(0)
})
