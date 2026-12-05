import { test, expect } from '@playwright/test'

test('About appears while the courtyard releases, including on reverse scroll', async ({ page }) => {
  await page.goto('/')
  const about = page.locator('#about')
  const seek = async fraction => {
    await page.evaluate(fraction => {
      const hero = document.querySelector('.courtyard-scroll')
      const pinRange = hero.offsetHeight - hero.firstElementChild.clientHeight
      scrollTo({top: hero.offsetTop + pinRange * (.7 + 1.95 * fraction) / 2.65, behavior: 'instant'})
    }, fraction)
  }
  await seek(.875)
  await expect(about).toHaveCSS('opacity', '0')
  await seek(.97)
  await expect.poll(() => about.evaluate(el => Number(getComputedStyle(el).opacity))).toBeGreaterThan(.55)
  await expect(about.getByRole('heading')).toBeInViewport()
  await seek(.875)
  await expect(about).toHaveCSS('opacity', '0')
  await page.goto('/#about')
  await expect(about).toHaveCSS('opacity', '1')
  await expect(about.getByRole('heading')).toBeInViewport()
  await expect(page.getByRole('navigation').getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'location')
  await expect(about).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(about.locator('.about-aperture')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
})

test('mobile About uses a shared viewport with motion and follows the hero with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 })
  await page.goto('/#about')
  const measure = () => page.evaluate(() => {
    const hero = document.querySelector('#top')
    const about = document.querySelector('#about')
    return {
      overlap: Math.round(hero.getBoundingClientRect().bottom - about.getBoundingClientRect().top),
      heroHeight: hero.clientHeight,
      viewport: hero.firstElementChild.clientHeight,
      gapAfterCopy: Math.round(document.querySelector('#work').getBoundingClientRect().top - about.getBoundingClientRect().bottom)
    }
  })
  const animated = await measure()
  expect(animated.overlap).toBe(animated.viewport)
  expect(animated.gapAfterCopy).toBe(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#about')
  await expect.poll(async () => {
    const layout = await measure()
    return layout.heroHeight - layout.viewport
  }).toBe(0)
  const reduced = await measure()
  expect(reduced.overlap).toBe(0)
  expect(reduced.heroHeight).toBe(reduced.viewport)
  expect(reduced.gapAfterCopy).toBe(0)
  await expect(page.getByRole('heading', {name: 'About', exact: true})).toBeInViewport()
})
