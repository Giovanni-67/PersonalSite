import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/#about')
  await page.evaluate(() => document.fonts.ready)
})

test('one glass indicator follows pointer and keyboard selection without resizing the navbar', async ({ page }) => {
  const nav = page.getByRole('navigation')
  const shell = page.locator('.nav-shell')
  const height = (await shell.boundingBox()).height
  const glass = nav.locator('[data-glass-highlight]')
  await expect(glass).toHaveCount(1)
  for (const name of ['About', 'Experience', 'Education', 'Work', 'Contact']) {
    const link = nav.getByRole('radio', { name, exact: true })
    if (name === 'Contact') await link.press('Space')
    else await link.click()
    await expect.poll(async () => {
      const [pill, target] = await Promise.all([glass.boundingBox(), link.boundingBox()])
      return Math.max(...['x', 'y', 'width', 'height'].map(key => Math.abs(pill[key] - target[key])))
    }).toBeLessThan(1)
    expect(Math.abs((await shell.boundingBox()).height - height)).toBeLessThan(1)
  }
  await page.getByRole('link', { name: 'Giovanni Peila, back to top' }).focus()
  await page.mouse.move(50, 300)
  await expect(nav.getByRole('radio', {name:'Contact'})).toBeChecked()
})

for (const [theme, ink] of [['light', 'rgb(36, 43, 44)'], ['dark', 'rgb(234, 232, 227)']]) {
  test(`Ink ${theme} uses its legible navbar ink on direct entry`, async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem('portfolio-theme-choice', value), theme)
    for (const section of ['top', 'about', 'work', 'education']) {
      // beforeEach already loaded '/', so a bare hash change would keep the old
      // document. Reload so the saved preference is read on a fresh first paint.
      await page.goto('/#' + section)
      await page.reload()
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      if (section === 'top') await expect(page.locator('.site-header')).toBeHidden()
      else await expect(page.locator('.site-header .brand')).toHaveCSS('color', ink)
    }
  })
}

test('touch layout keeps mobile navigation usable without desktop glass or pointer effects', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    const page = await context.newPage()
    await page.goto(baseURL + '#about')
    await expect(page.locator('[data-glass-highlight]')).toHaveCount(0)
    await page.getByRole('combobox', { name: 'Navigate to section' }).tap()
    await page.getByRole('listbox').getByRole('option', { name: 'Work', exact: true }).tap()
    await expect(page.locator('#work h2')).toBeInViewport()
    await expect(page.getByRole('combobox', { name: 'Navigate to section' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  } finally { await context.close() }
})

test('hero stops rendering WebGL when offscreen and stays retired on return', async ({ browser, baseURL }) => {
  const context = await browser.newContext()
  try {
    await context.addInitScript(() => {
      window.beamDraws = 0
      const prototype = WebGL2RenderingContext.prototype
      const draw = prototype.drawElements
      prototype.drawElements = function (...args) {
        if (this.canvas.matches?.('.terrain-view')) window.beamDraws++
        return draw.apply(this, args)
      }
    })
    const page = await context.newPage()
    await page.goto(baseURL)
    await expect.poll(() => page.evaluate(() => window.beamDraws)).toBeGreaterThan(5)
    await page.getByRole('link',{name:'Skip to selected work'}).press('Enter')
    await page.getByRole('radio', { name: 'Skills', exact: true }).click()
    await expect(page).toHaveURL(/#skills$/)
    const drawsDuring = () => page.evaluate(async () => {
      const before = window.beamDraws
      await new Promise(resolve => setTimeout(resolve, 250))
      return window.beamDraws - before
    })
    await expect.poll(drawsDuring).toBe(0)
    await page.getByRole('link', { name: 'Giovanni Peila, back to top' }).click()
    await expect(page.locator('#about')).toBeInViewport()
    await expect(page.locator('.terrain-view')).toHaveCount(0)
    expect(await drawsDuring()).toBe(0)
  } finally { await context.close() }
})
