import { test, expect } from '@playwright/test'
import { projects } from '../../src/data/portfolio.js'
import { studyFor } from '../../src/data/projectStudies.js'

test.use({ reducedMotion: 'reduce' })

for (const [width, height, theme] of [[1440, 900, 'dark'], [820, 1024, 'light'], [390, 844, 'light'], [320, 670, 'light']]) {
  test(`all six project studies retain three complete sections at ${width}px`, async ({ page }, testInfo) => {
    test.setTimeout(120000)
    await page.setViewportSize({ width, height })
    await page.addInitScript(value => localStorage.setItem('portfolio-theme-choice', value), theme)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.url())
    })
    await page.goto('./#work')
    const wall = page.locator('.work-wall')
    const dialog = page.getByRole('dialog')
    expect(projects.map(p => p.variant)).toEqual(['newton', 'exam', 'minecraft', 'slo', 'rewind', 'redis'])
    for (const [index, project] of projects.entries()) {
      const study = studyFor(project)
      if (index) await wall.press('ArrowRight')
      await expect(page.locator('.work-selected h3')).toHaveText(project.title)
      if (project.variant === 'redis') await expect(page.locator('.work-selected .work-stack')).toHaveText('Python / TCP sockets / Threading / JSON')
      await page.locator('#work .work-link').click()
      await expect(dialog).toHaveAccessibleName(project.title)
      if (width <= 720) {
        await expect(dialog.locator('.architecture-stage')).toHaveAttribute('data-view', 'read')
        await expect(dialog.getByRole('button', { name: '3D View' })).toHaveCount(0)
        await expect(page.locator('.work-wall canvas')).toHaveCount(0)
      }
      const navigation = dialog.getByRole('navigation', {name: 'Project sections'})
      const steps = navigation.getByRole('button')
      await expect(steps.nth(0)).toHaveAttribute('aria-current', 'location')
      await expect(steps.nth(2)).toBeInViewport()
      const regions = dialog.locator('.study-detail > *')
      await expect(regions).toHaveCount(3)
      const title = regions.nth(0), architecture = regions.nth(1), notes = regions.nth(2)
      await expect(title.locator('h2')).toHaveText(project.title)
      await expect(title).toContainText(project.context || project.status)
      await expect(page.locator('.work-wall .poster-description')).toContainText(project.description)
      await expect(title).toContainText(study.overview)
      await expect(title).not.toContainText(project.description)
      await expect(title.locator('img')).toHaveCount(project.variant === 'newton' ? 1 : 0)
      if (project.variant === 'newton') await title.locator('img').evaluate(img => img.decode())
      if (project.variant === 'slo') {
        await expect(title.getByRole('link', { name: /Try SLO Opportunities/ })).toHaveAttribute('href', 'https://giovanni-67.github.io/Cal-Poly-Opportunities/')
      }
      await expect(architecture.locator('h3')).toHaveText('Inside The Project')
      await expect(architecture.locator('.architecture-plate')).toHaveCount(study.layers.length)
      const front = await architecture.locator('.architecture-plate').first().boundingBox()
      expect(front.x).toBeGreaterThanOrEqual(0)
      expect(front.x + front.width).toBeLessThanOrEqual(width)
      await expect(architecture.locator('.study-action')).toHaveText(study.action)
      await expect(notes.locator('h3')).toHaveText(
        { newton: 'Case Study', minecraft: 'Professional Experience' }[project.variant] || 'Project Details'
      )
      await expect(notes).toContainText(study.problem)
      await expect(notes).toContainText(study.example)
      if (project.variant === 'newton') {
        await expect(notes.getByRole('link', { name: /The Primer/ })).toHaveAttribute('href', 'https://www.ycombinator.com/rfs/')
        await expect(notes).not.toContainText('not a Y Combinator project')
      }
      await expect(notes.locator('li')).toHaveText(project.details)
      await expect(title).toContainText(study.decision)
      await expect(title.locator('.study-links a svg')).toHaveCount(0)
      for (const href of [study.source, project.url].filter(Boolean)) {
        await expect(title.locator(`a[href="${href}"]`)).toBeVisible()
      }
      for (const [name, region] of [['title', title], ['architecture', architecture], ['notes', notes]]) {
        if (name === 'title') {
          // Capture the actual opening position, including clearance for the fixed Back button.
          const heading = await title.locator('h2').boundingBox()
          const back = await dialog.getByRole('button', { name: 'Back To Projects' }).boundingBox()
          expect(heading.y).toBeGreaterThanOrEqual(0)
          expect(heading.y >= back.y + back.height || heading.x >= back.x + back.width).toBe(true)
        } else {
          const isDiagram = name === 'architecture'
          const cue = isDiagram ? title.getByRole('button', {name: 'Learn More'}) :
            architecture.getByRole('button', {name: 'Continue To ' + await notes.locator('h3').textContent()})
          await cue.click()
          await expect(region.locator('h3')).toBeFocused()
          await expect(steps.nth(isDiagram ? 1 : 2)).toHaveAttribute('aria-current', 'location')
          await expect(navigation).toBeInViewport()
          const bar = await dialog.locator('.study-bar').boundingBox()
          expect((await region.locator('h3').boundingBox()).y).toBeGreaterThanOrEqual(bar.y + bar.height - 1)
        }
        await expect(region).toBeInViewport()
        expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true)
        await expect(dialog.locator('.study-landscape')).toBeInViewport()
        await page.screenshot({ path: testInfo.outputPath(`${project.variant}-${name}.jpg`) })
      }
      await steps.first().press('Enter')
      await expect(title.locator('h2')).toBeInViewport()
      await expect(steps.first()).toHaveAttribute('aria-current', 'location')
      await page.keyboard.press('Escape')
      await expect(dialog).toHaveCount(0)
    }
    expect(errors).toEqual([])
  })
}

test('project sheets wait for Satoshi before painting their titles', async ({ page }) => {
  await page.route('**/Satoshi-Variable.woff2', async route => {
    await new Promise(resolve => setTimeout(resolve, 800))
    await route.continue()
  })
  await page.addInitScript(() => {
    window.titleFonts = []
    const draw = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (text.startsWith('Newton') && this.canvas.height === 1200) {
        window.titleFonts.push(document.fonts.check(this.font))
      }
      return draw.call(this, text, ...args)
    }
  })
  await page.goto('./#work')
  await expect.poll(() => page.evaluate(() => window.titleFonts.length)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.titleFonts.every(Boolean))).toBe(true)
})
