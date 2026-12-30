import { test, expect } from '@playwright/test'

const top = locator => locator.evaluate(element => Math.abs(element.getBoundingClientRect().top))

async function expectAboutLanding(page, phone = false) {
  const about = page.locator('#about')
  await expect(page).toHaveURL(/#about$/, { timeout: 3000 })
  await expect(page.locator('#top')).toHaveAttribute('data-state', 'complete')
  await expect(page.locator('.terrain-view')).toHaveCount(0)
  await expect(about).toBeFocused()
  await expect.poll(() => top(about)).toBeLessThan(2)
  await expect(page.locator('#about-heading')).toBeInViewport()
  if (phone) {
    await expect(page.locator('#phone-links a[href="#about"]')).toHaveAttribute('aria-current', 'location')
  } else {
    await expect(page.getByRole('radio', { name: 'About', exact: true })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Work', exact: true })).not.toBeChecked()
  }
  await page.waitForTimeout(750)
  expect(await top(about)).toBeLessThan(2)
  expect(await page.locator('#work').evaluate(element => element.getBoundingClientRect().top)).toBeGreaterThan(0)
}

for (const method of ['pointer', 'keyboard']) {
  test(`desktop early Skip lands and keeps focus on About (${method})`, async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('#top')).toHaveAttribute('data-state', 'intro')
    const skip = page.locator('.skip-link')
    await expect(skip).toBeVisible()
    if (method === 'keyboard') {
      await page.keyboard.press('Tab')
      await expect(skip).toBeFocused()
      await page.keyboard.press('Enter')
    } else await skip.click()
    await expectAboutLanding(page)
  })
}

test('desktop resting Skip lands and keeps focus on About', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#top')).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
  await page.locator('.skip-link').click()
  await expectAboutLanding(page)
})

test('phone tap Skip lands and keeps focus on About', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await page.locator('.skip-link').tap()
    await expectAboutLanding(page, true)
  } finally {
    await page.close()
  }
})
