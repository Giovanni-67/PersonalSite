import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
})

test('one glass indicator follows hover and keyboard focus without resizing the navbar', async ({ page }) => {
  const nav = page.getByRole('navigation')
  const shell = page.locator('.nav-shell')
  const height = (await shell.boundingBox()).height
  const glass = nav.locator('.nav-liquid-indicator')
  await expect(glass).toHaveCount(1)
  for (const name of ['About', 'Experience', 'Education', 'Work', 'Contact']) {
    const link = nav.getByRole('link', { name, exact: true })
    if (name === 'Contact') await link.focus()
    else await link.hover()
    await expect.poll(async () => {
      const [pill, target] = await Promise.all([glass.boundingBox(), link.boundingBox()])
      return Math.max(...['x', 'y', 'width', 'height'].map(key => Math.abs(pill[key] - target[key])))
    }).toBeLessThan(1)
    expect(Math.abs((await shell.boundingBox()).height - height)).toBeLessThan(1)
  }
  await page.getByRole('link', { name: 'Giovanni Peila, back to top' }).focus()
  await page.mouse.move(50, 300)
  await expect(nav.locator('.nav-liquid-indicator')).toHaveCSS('opacity', '0')
})

for (const [theme, ink] of [['light', 'rgb(25, 25, 27)'], ['dark', 'rgb(239, 239, 236)']]) {
  test(`Chrome ${theme} uses its legible navbar ink on direct entry`, async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem('portfolio-theme-choice', value), theme)
    for (const section of ['top', 'about', 'work', 'education']) {
      await page.goto('/#' + section)
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await expect(page.locator('.site-header .brand')).toHaveCSS('color', ink)
    }
  })
}

test('touch layout keeps mobile navigation usable without desktop glass or pointer effects', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    const page = await context.newPage()
    await page.goto(baseURL)
      await expect(page.locator('.nav-liquid-indicator')).toHaveCount(0)
    await page.getByRole('button', { name: 'Open navigation' }).tap()
    await page.getByRole('navigation').getByRole('link', { name: 'Work', exact: true }).tap()
    await expect(page.locator('#work h2')).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  } finally { await context.close() }
})

test('hero stops rendering WebGL when offscreen and resumes on return', async ({ browser, baseURL }) => {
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
    await page.getByRole('navigation').getByRole('link', { name: 'Skills', exact: true }).click()
    await expect(page).toHaveURL(/#skills$/)
    const drawsDuring = () => page.evaluate(async () => {
      const before = window.beamDraws
      await new Promise(resolve => setTimeout(resolve, 250))
      return window.beamDraws - before
    })
    await expect.poll(drawsDuring).toBe(0)
    await page.getByRole('link', { name: 'Giovanni Peila, back to top' }).click()
    await expect(page.locator('.terrain-view')).toBeInViewport()
    const before = await page.evaluate(() => window.beamDraws)
    await page.mouse.move(400, 350)
    await page.mouse.down()
    await page.mouse.move(450, 360, { steps: 3 })
    await page.mouse.up()
    await expect.poll(() => page.evaluate(() => window.beamDraws)).toBeGreaterThan(before)
  } finally { await context.close() }
})
