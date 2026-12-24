import { test, expect } from '@playwright/test'

for (const viewport of [{ width: 2269, height: 1300 }, { width: 390, height: 844 }]) {
  test(`themes update the site and persist at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.goto('/#about')
    await expect(page.getByRole('heading', { name: 'Giovanni Peila', exact: true })).toBeAttached()
    for (const theme of ['dark', 'light']) {
      if (viewport.width <= 720) {
        await page.locator('.phone-trigger').click()
        await page.locator('.phone-theme').click()
      } else await page.getByRole('button', { name: `Change theme to ${theme}` }).click()
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      if (viewport.width <= 720) await expect(page.locator('.phone-theme')).toHaveText(theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')
      else await expect(page.locator('.theme-switch')).toHaveAttribute('title', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')
    }
    for (const section of ['#about', '#skills', '#contact']) {
      await page.locator(section).scrollIntoViewIfNeeded()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    }
    expect(errors).toEqual([])
  })
}
