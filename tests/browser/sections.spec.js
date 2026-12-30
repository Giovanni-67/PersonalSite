import { navigate } from './controls'
import { test, expect } from '@playwright/test'

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 650 }, { width: 375, height: 812 }]) {
  test(`sections fit their content without clipping at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/#about')
    await page.evaluate(() => document.fonts.ready)
    for (const id of ['about', 'experience', 'education', 'skills']) {
      const section = page.locator(`#${id}`)
      await navigate(page, id[0].toUpperCase() + id.slice(1))
      await expect(page).toHaveURL(new RegExp(`#${id}$`))
      await expect.poll(() => section.evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
      const sectionBox = await section.boundingBox()
      if (['experience','education'].includes(id)) {
        const gap = await section.evaluate(el => {
          const next = el.nextElementSibling.querySelector('h2')
          const last = el.querySelector('.career__detail, .academic__columns')
          return next.getBoundingClientRect().top - last.getBoundingClientRect().bottom
        })
        expect(Math.abs(gap - Math.min(144, Math.max(96, viewport.width / 10)))).toBeLessThan(1)
      }
      const heading = section.getByRole('heading', {level: 2})
      await expect(heading).toHaveCSS('transform', 'none')
      const navbar = await page.locator('.nav-shell').boundingBox()
      expect((await heading.boundingBox()).y).toBeGreaterThan(navbar.y + navbar.height)
      const content = section.locator(':scope > div').first()
      const contentBox = await content.boundingBox()
      expect(contentBox.y + contentBox.height).toBeLessThanOrEqual(sectionBox.y + sectionBox.height + 1)
    }
    // Expanded coursework is allowed to grow the section, never overflow it.
    const lastCourse = page.getByRole('button', { name: 'AP CS A AP Computer Science A', exact: true })
    // Keep the mouse out of the rows while keyboard focus scrolls them into view.
    await page.mouse.move(0, 0)
    await lastCourse.focus()
    await expect(lastCourse).toHaveAttribute('aria-expanded', 'true')
    const summary = lastCourse.locator('..').locator('.coursework__summary')
    await expect.poll(() => summary.evaluate(element => element.clientHeight)).toBeGreaterThan(20)
    // Measure both rectangles in one frame: focus can still be scrolling.
    await expect.poll(() => summary.evaluate(element => {
      const sectionBottom = document.getElementById('education').getBoundingClientRect().bottom
      return sectionBottom - element.getBoundingClientRect().bottom
    })).toBeGreaterThan(0)
    const contact = page.locator('#contact')
    await navigate(page, 'Contact')
    await expect(contact).toBeInViewport()
    expect((await contact.boundingBox()).height).toBeLessThan(viewport.height * .8)
    const links = contact.getByRole('link')
    await expect(links).toHaveCount(3)
    for (const link of await links.all()) await expect(link).toBeInViewport({ratio: .99})
    const contentBounds = await contact.locator('h2, a, button').evaluateAll(elements =>
      elements.map(el => el.getBoundingClientRect()).map(({left, right}) => ({ left, right })))
    expect(contentBounds.length).toBeGreaterThan(1)
    for (const { left, right } of contentBounds) {
      expect(left).toBeGreaterThanOrEqual(0)
      expect(right).toBeLessThanOrEqual(viewport.width)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(errors).toEqual([])
  })
}

test('the courtyard holds the intro and releases its renderer on navigation', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.terrain-view')).toBeVisible()
  await page.mouse.wheel(0, 240)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await page.getByRole('link',{name:'Skip to About'}).press('Enter')
  await expect(page.locator('.terrain-view')).toHaveCount(0)
  await expect(page.locator('#about-heading')).toBeInViewport()
})
