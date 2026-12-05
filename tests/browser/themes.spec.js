import { test, expect } from '@playwright/test'

for (const viewport of [{ width: 2269, height: 1300 }, { width: 390, height: 844 }]) {
  test(`themes update the site and persist at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    await page.goto('/')
    await expect(page.locator('.site-loader')).toBeHidden()
    await expect(page.locator('h1')).toHaveText('GiovanniPeila')
    await expect(page.locator('h1')).toHaveCSS('font-family', /Georgia/)
    await expect(page.locator('.nav-shell-refraction')).toHaveCSS('overflow', 'clip')
    await expect(page.locator('.hero-summary')).toHaveCount(0)
    await expect(page.locator('.wordmark-dot')).toHaveCount(0)
    await expect(page.locator('.fluid-surface')).toHaveAttribute('data-ready', 'true')
    for (const theme of ['chrome', 'jade', 'abyss']) {
      const before = await page.locator('#work').evaluate(element => getComputedStyle(element).backgroundColor)
      await page.getByRole('button', { name: `Change theme to ${theme}`, exact: true }).click()
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await expect(page.locator('h1')).toHaveCSS('font-family', /Georgia/)
      const expected = await page.evaluate(() => { const probe = document.createElement('div'); probe.style.backgroundColor = 'var(--bone)'; document.body.append(probe); const color = getComputedStyle(probe).backgroundColor; probe.remove(); return color })
      await expect(page.locator('#work')).toHaveCSS('background-color', expected)
      expect(expected).not.toBe(before)
    }
    await page.getByRole('button', { name: 'Change theme to chrome', exact: true }).click()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'chrome')
    await expect(page.locator('.site-loader')).toBeHidden()
    expect(await page.locator('.gallery-grid').evaluate(element => element.getBoundingClientRect().width / innerWidth)).toBeGreaterThan(.88)
    for (const section of ['#about', '#skills', '#contact']) {
      await page.locator(section).scrollIntoViewIfNeeded()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
    }
    expect(errors).toEqual([])
  })
}

test('a saved Cobalt preference migrates to Abyss before first paint', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('portfolio-theme-choice','cobalt'))
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme','abyss')
  await expect(page.locator('.theme-name')).toHaveText('abyss')
  expect(await page.evaluate(()=>localStorage.getItem('portfolio-theme-choice'))).toBe('abyss')
})
