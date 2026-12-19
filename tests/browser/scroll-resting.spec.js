import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 1880, height: 1320 } })
test.beforeEach(async ({ page }) => {
  await page.goto('/#about')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.site-loader')).toBeHidden()
})

test('keyboard input cancels a pending wheel settle', async ({ page }) => {
  const section = page.locator('#skills')
  const start = await section.evaluate(element => element.getBoundingClientRect().top + scrollY)
  await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), start - 220)
  await expect.poll(() => section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(220)
  await page.mouse.wheel(0, 140)
  await expect.poll(() => section.evaluate(element => Math.round(element.getBoundingClientRect().top)), { intervals: [10] }).toBe(80)
  await page.keyboard.press('Escape')
  // Wait beyond the idle threshold to prove the cancelled correction stays cancelled.
  await page.waitForTimeout(500)
  expect(await section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(80)
})

test('small repeated wheel steps can leave a settled chapter in either direction', async ({ page }) => {
  await page.locator('#about').evaluate(el => el.scrollIntoView({behavior: 'instant'}))
  const section = page.locator('#experience')
  for (const direction of [1, -1]) {
    await page.getByRole('radio', { name: 'Experience', exact: true }).click()
    await expect.poll(() => section.evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
    for (const step of [1, 2]) {
      await page.mouse.wheel(0, direction * 80)
      await expect.poll(() => section.evaluate(element => Math.round(element.getBoundingClientRect().top)), { intervals: [10] }).toBe(-direction * 80 * step)
      await page.waitForTimeout(500)
      expect(await section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(-direction * 80 * step)
    }
  }
})

test.describe('short initial viewport', () => {
test.use({ viewport: { width: 900, height: 700 } })
test('long sections remain freely scrollable', async ({ page }) => {
  // Education's expanded coursework outgrows a short viewport, so it is the section
  // that must stay freely scrollable rather than snapping back.
  await page.locator('#about').evaluate(el => el.scrollIntoView({behavior: 'instant'}))
  await page.getByRole('combobox', { name: 'Navigate to section' }).click()
  await page.getByRole('option', { name: 'Education', exact: true }).click()
  const section = page.locator('#education')
  await expect.poll(() => section.evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
  expect(await section.evaluate(element => element.clientHeight)).toBeGreaterThanOrEqual(700)
  await page.mouse.wheel(0, 80)
  await expect.poll(() => section.evaluate(element => Math.round(element.getBoundingClientRect().top)), { intervals: [10] }).toBe(-80)
  await page.waitForTimeout(500)
  expect(await section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(-80)
})
})

for (const mode of ['mobile', 'reduced motion']) {
  test.describe(`${mode} initial layout`, () => {
  // Configure the browser before beforeEach loads the app. Resizing a desktop
  // page here races GSAP's pin teardown and changes the stored scroll target.
  test.use(mode === 'mobile'
    ? { viewport: { width: 375, height: 812 } }
    : { reducedMotion: 'reduce' })
  test(`${mode} does not automatically reposition wheel scrolling`, async ({ page }) => {
    await expect(page.locator('.pin-spacer')).toHaveCount(0)
    const section = page.locator('#skills')
    const start = await section.evaluate(element => element.getBoundingClientRect().top + scrollY)
    await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), start - 220)
    await expect.poll(() => section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(220)
    await page.mouse.wheel(0, 140)
    await expect.poll(() => section.evaluate(element => Math.round(element.getBoundingClientRect().top)), { intervals: [10] }).toBe(80)
    await page.waitForTimeout(500)
    expect(await section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(80)
  })
  })
}

test('desktop-to-mobile resize settles before subsequent wheel scrolling', async ({ page }) => {
  await expect(page.locator('#work')).not.toHaveCSS('position','fixed')
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(page.locator('.pin-spacer')).toHaveCount(0)
  await expect(page.locator('.work-wall')).toHaveCSS('transform', 'none')
  // Resize is its own flow: wait for stable document geometry, not a guessed
  // sleep or a cached target from the outgoing desktop layout.
  let previous
  let stableSince = Date.now()
  await expect.poll(async () => {
    const current = await page.locator('#skills').evaluate(element => JSON.stringify({
      top: element.getBoundingClientRect().top + scrollY,
      height: document.documentElement.scrollHeight,
      scroll: scrollY,
    }))
    if (current !== previous) { previous = current; stableSince = Date.now() }
    return Date.now() - stableSince
  }).toBeGreaterThan(300)
  const section = page.locator('#skills')
  const start = await section.evaluate(element => element.getBoundingClientRect().top + scrollY)
  await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), start - 220)
  await expect.poll(() => section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(220)
  await page.mouse.wheel(0, 140)
  await expect.poll(() => section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(80)
  await page.waitForTimeout(500)
  expect(await section.evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(80)
})
