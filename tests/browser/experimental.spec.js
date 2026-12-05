import { test, expect } from '@playwright/test'

test('fluid hero loads without shader errors and all projects expand and return focus', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('/')
  await expect(page.locator('.site-loader')).toBeHidden()
  await expect(page.locator('.fluid-surface')).toHaveAttribute('data-ready', 'true')
  await page.mouse.move(1100, 450)
  await page.mouse.move(950, 600, { steps: 15 })
  await page.getByRole('link', { name: 'Work', exact: true }).click()
  await expect.poll(() => page.locator('#work').evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(2)
  const cards = page.locator('.gallery-card')
  await expect(cards).toHaveCount(6)
  await expect(cards.first().getByRole('heading')).toHaveText('Newton — AI Study Companion')
  for (const card of await cards.all()) {
    const button = card.getByRole('button')
    await button.scrollIntoViewIfNeeded()
    await button.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('li').first()).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Back to projects' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(button).toBeFocused()
  }
  expect(errors).toEqual([])
})

for (const viewport of [{ width: 390, height: 844 }, { width: 900, height: 700 }]) {
  test(`gallery is usable at ${viewport.width} with keyboard and reduced motion`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('.site-loader')).toBeHidden()
    await expect(page.getByText('The tools I work with, the directions that interest me, and the languages I speak.')).toHaveCount(0)
    for (const button of await page.locator('.gallery-media').all()) {
      await button.scrollIntoViewIfNeeded(); await button.focus(); await button.press('Enter')
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      expect(await dialog.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
      await dialog.getByRole('button', { name: 'Back to projects' }).click()
      await expect(dialog).toHaveCount(0)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  })
}
