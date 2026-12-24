import { test, expect } from '@playwright/test'

import { navigate as openNavLink } from './controls'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
})

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 956, height: 1320 },
  { width: 375, height: 812 },
  { width: 1280, height: 650 },
  { width: 1280, height: 800, reducedMotion: 'reduce' },
]) {
  test.describe(`initial navigation layout ${viewport.width}x${viewport.height}`, () => {
  test.use({ viewport: { width: viewport.width, height: viewport.height }, reducedMotion: viewport.reducedMotion || 'no-preference' })
  test(`Work lands flush from above and below without reversing at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    for (const origin of ['top', 'about', 'skills', 'contact']) {
      if (origin !== 'top') await openNavLink(page, origin[0].toUpperCase() + origin.slice(1))
      const source = page.locator(`#${origin}`)
      // Contact can be shorter or taller than the viewport; anchors clamp at the page end.
      await expect.poll(() => source.evaluate(element => {
        const start = element.getBoundingClientRect().top + scrollY
        return Math.abs(scrollY - Math.min(start, document.documentElement.scrollHeight - innerHeight))
      })).toBeLessThan(1)
      const target = await page.locator('#work').evaluate(element => {
        const anchor = element.parentElement.classList.contains('pin-spacer') ? element.parentElement : element
        return anchor.getBoundingClientRect().top - document.querySelector("#about").getBoundingClientRect().top
      })
      const before = await page.evaluate(() => -document.querySelector("#about").getBoundingClientRect().top)
      await page.evaluate(() => {
        window.navigationPositions = []
        window.recordNavigation = true
        const sample = () => {
          // Measure from About because the intro is removed during the skip.
          window.navigationPositions.push(-document.querySelector('#about').getBoundingClientRect().top)
          if (window.recordNavigation) requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
      if (origin === 'top') await page.getByRole('link',{name:'Skip to selected work'}).press('Enter')
      else await openNavLink(page, 'Work')
      await expect(page).toHaveURL(/#work$/)
      await expect.poll(() => page.locator('#work').evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
      await expect.poll(() => page.evaluate(target => Math.abs(scrollY - target), target)).toBeLessThan(1)
      // Detect late pin/anchor corrections as well as the initial landing.
      await page.waitForTimeout(300)
      const samples = await page.evaluate(() => { window.recordNavigation = false; return window.navigationPositions })
      const direction = Math.sign(target - before)
      const reversals = samples.slice(1).filter((position, index) => (position - samples[index]) * direction < -2)
      expect(reversals, `No scroll reversals from ${origin}`).toEqual([])
      expect(await page.locator('#work').evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
      const first = page.getByRole('group', { name: 'Project scrolls' })
      await expect(first).toBeInViewport()
      expect((await first.boundingBox()).x).toBeGreaterThanOrEqual(-1)
    }
  })
  })
}

test('the intro starts without a selection and returning to About keeps one selection', async ({ page }) => {
  const nav = page.getByRole('navigation')
  const about = nav.getByRole('radio', { name: 'About', exact: true })
  await expect(nav).toBeHidden()
  await page.getByRole('link', { name: 'Skip to selected work' }).press('Enter')
  for (const method of ['brand', 'wheel']) {
    const work = nav.getByRole('radio', { name: 'Work', exact: true })
    await work.click()
    await expect(work).toBeChecked()
    if (method === 'brand') await page.getByRole('link', { name: 'Giovanni Peila, back to top' }).click()
    else await page.mouse.wheel(0, -50000)
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await expect(about).toBeChecked()
    await work.hover()
    await work.focus()
    await expect(about).toBeChecked()
    await expect(nav.locator('[data-glass-highlight]')).toHaveCount(1)
  }
})

test('keyboard skip link and repeated Work navigation return to the gallery', async ({page}) => {
  const work=page.locator('#work')
  const skip=page.getByRole('link',{name:'Skip to selected work'})
  await skip.focus()
  await skip.press('Enter')
  await expect(work).toBeFocused()
  await page.locator('#contact').scrollIntoViewIfNeeded()
  await page.getByRole('radio',{name:'Work',exact:true}).press('Space')
  await expect.poll(()=>work.evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(1)
})
