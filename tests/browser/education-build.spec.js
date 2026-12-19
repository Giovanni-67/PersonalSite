import { test, expect } from '@playwright/test'

test.use({ reducedMotion: 'no-preference' })

test('education stays hidden before entry and starts at the viewport edge', async ({ page }) => {
  await page.goto('/#experience')
  const sheet = page.locator('.academic__sheet')
  await sheet.evaluate(element => scrollTo({ top: element.getBoundingClientRect().top + scrollY - innerHeight - 20, behavior: 'instant' }))
  await expect(sheet).toHaveAttribute('data-reveal-pending', 'true')
  await expect(sheet).toHaveCSS('visibility', 'hidden')
  await page.evaluate(() => scrollBy({ top: 40, behavior: 'instant' }))
  await expect(page.locator('.academic__construction')).toHaveCount(1)
  await expect(sheet).toHaveCSS('visibility', 'visible')
  expect(await sheet.evaluate(element => element.getBoundingClientRect().top)).toBeGreaterThan(await page.evaluate(() => innerHeight * .85))
})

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

test('hover waits for the final brush stroke and follows the current course', async ({ page }) => {
  await page.goto('/#education')
  const layer = page.locator('.academic__construction')
  await expect(layer).toHaveCount(1)
  const sheet = page.locator('.academic__sheet')
  await sheet.evaluate(el => {
    for (const animation of el.getAnimations({ subtree: true })) {
      animation.pause()
      animation.currentTime = 2700
    }
  })
  const courses = page.locator('.coursework button')
  await courses.first().hover()
  await courses.nth(1).hover()
  await expect(layer).toHaveCount(1)
  await expect(page.locator('.coursework [aria-expanded=true]')).toHaveCount(0)
  await sheet.evaluate(el => el.getAnimations({ subtree: true }).forEach(a => a.play()))
  await expect(layer).toHaveCount(0)
  await expect(courses.nth(1)).toHaveAttribute('aria-expanded', 'true')
  await expect(courses.first()).toHaveAttribute('aria-expanded', 'false')
  await page.mouse.move(1, 1)
  await expect(courses.nth(1)).toHaveAttribute('aria-expanded', 'false')
})
