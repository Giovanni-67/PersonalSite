import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  await expect(page.locator('.site-loader')).toBeHidden()
})

test('one glass indicator follows hover and keyboard focus without resizing the navbar', async ({ page }) => {
  const nav = page.getByRole('navigation')
  const shell = page.locator('.nav-shell')
  const height = (await shell.boundingBox()).height
  const glass = nav.locator('.nav-liquid-indicator')
  await expect(glass).toHaveCount(1)
  await expect(glass).toHaveCSS('border-top-width', '0px')
  const lens = nav.locator('.nav-liquid-indicator')
  await expect(lens).toHaveCSS('overflow', 'clip')
  const extraLayers = lens.locator(':scope > :not(.nav-item__liquid)')
  for (const layer of await extraLayers.all()) await expect(layer).toBeHidden()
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

test('header follows the surface beneath it on direct entry', async ({ page }) => {
  for(const id of ['top','about','work','education']){
    await page.goto('/#'+id)
    const header=page.locator('.site-header')
    await expect(header).toHaveAttribute('data-tone',id==='top'?'dark':'light')
    const ink=await page.evaluate(dark=>getComputedStyle(document.documentElement).getPropertyValue(dark?'--bone':'--ink').trim(),id==='top')
    const rgb=ink.slice(1).match(/../g).map(v=>parseInt(v,16)).join(', ')
    await expect(header.locator('.brand')).toHaveCSS('color','rgb('+rgb+')')
    await expect(header.locator('.nav-shell-refraction')).toHaveCSS('backdrop-filter',/blur/)
  }
})

test('touch layout keeps mobile navigation usable without desktop glass or pointer effects', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    const page = await context.newPage()
    await page.goto(baseURL)
    await expect(page.locator('.site-loader')).toBeHidden()
    await expect(page.locator('.nav-liquid-indicator')).toHaveCount(0)
    await page.getByRole('button', { name: 'Open navigation' }).tap()
    await page.getByRole('navigation').getByRole('link', { name: 'Work', exact: true }).tap()
    await expect(page.locator('.gallery-card').first().getByRole('button')).toBeInViewport()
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
      const draw = prototype.drawArrays
      prototype.drawArrays = function (...args) {
        window.beamDraws++
        return draw.apply(this, args)
      }
    })
    const page = await context.newPage()
    await page.goto(baseURL)
    await expect(page.locator('.site-loader')).toBeHidden()
    await expect.poll(() => page.evaluate(() => window.beamDraws)).toBeGreaterThan(5)
    await page.getByRole('navigation').getByRole('link', { name: 'About', exact: true }).click()
    await expect.poll(() => page.locator('#about').evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
    const drawsDuring = () => page.evaluate(async () => {
      const before = window.beamDraws
      await new Promise(resolve => setTimeout(resolve, 250))
      return window.beamDraws - before
    })
    await expect.poll(drawsDuring).toBe(0)
    await page.getByRole('link', { name: 'Giovanni Peila, back to top' }).click()
    await expect.poll(drawsDuring).toBeGreaterThan(0)
  } finally { await context.close() }
})
