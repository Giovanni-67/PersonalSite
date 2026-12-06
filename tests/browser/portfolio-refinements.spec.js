import { test, expect } from '@playwright/test'

test('project details advertise and navigate to the content below', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/#project/newton')
  const dialog = page.getByRole('dialog')
  const cue = dialog.getByRole('button', { name: 'Learn more' })
  await expect(cue).toBeInViewport()
  await page.screenshot({ path: '.local/cinematic-performance/project-learn-more-desktop.png' })
  await cue.click()
  await expect(dialog.getByRole('heading', { name: 'Inside the project' })).toBeInViewport()
  await expect.poll(() => dialog.evaluate(el => el.scrollTop)).toBeGreaterThan(100)
  await page.setViewportSize({ width: 390, height: 780 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await dialog.evaluate(el => { el.scrollTop = 0 })
  await expect(cue).toBeInViewport()
  await expect(cue.locator('span')).toHaveCSS('animation-name', 'none')
  await page.screenshot({ path: '.local/cinematic-performance/project-learn-more-mobile.png' })
  await cue.click()
  await expect(dialog.getByRole('heading', { name: 'Inside the project' })).toBeInViewport()
  expect(errors).toEqual([])
})

test('contact heading matches the section scale and coursework exposes sourced detail', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#contact')
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    const sizes = await page.evaluate(() => ({
      contact: parseFloat(getComputedStyle(document.querySelector('#contact-title')).fontSize),
      about: parseFloat(getComputedStyle(document.querySelector('#about-heading')).fontSize)
    }))
    expect(sizes.contact).toBeLessThanOrEqual(sizes.about)
  }
  await page.screenshot({ path: '.local/cinematic-performance/contact-heading-mobile.png' })
  await page.goto('/#education')
  const course = page.getByRole('button', { name: 'CS 202 Computer Science II', exact: true })
  await course.focus()
  await expect(course).toHaveAttribute('aria-expanded', 'true')
  const detail = course.locator('..').locator('.coursework__summary')
  await expect(detail).toContainText('C++')
  await expect(detail.getByRole('link', { name: 'Instructor syllabus' })).toHaveAttribute('href', /kmess/)
  await page.screenshot({ path: '.local/cinematic-performance/coursework-detail-mobile.png' })
})

test('supplied instructor syllabuses appear as accurate course provenance without private document links', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#education')
  for (const [code, topic, instructor, term] of [
    ['CIT 230', 'polymorphism', 'Lina Shoshani', 'Spring 2026'],
    ['CIT 130', 'GUI components', 'Lina Shoshani', 'Fall 2025'],
    ['CIT 260', 'Jira', 'Karen Coombs', 'Fall 2025'],
    ['CIT 129', 'Python', 'James Pristas', 'Spring 2025']
  ]) {
    const button = page.getByRole('button', { name: new RegExp('^' + code + ' ') })
    await button.focus()
    await expect(button).toHaveAttribute('aria-expanded', 'true')
    const detail = button.locator('..').locator('.coursework__summary')
    await expect(detail).toContainText(topic)
    await expect(detail).toContainText(instructor)
    await expect(detail).toContainText(term)
    await expect(detail.getByRole('link')).toHaveCount(0)
  }
  await page.screenshot({ path: '.local/coursework-syllabuses/coursework-updated.png' })
})
