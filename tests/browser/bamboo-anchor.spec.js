import { test, expect } from '@playwright/test'

const codes = ['CSC 2001', 'CIT 230', 'CS 202', 'CIT 130', 'CIT 260', 'CIT 180', 'CIT 129', 'AP CS A']

async function measure(page) {
  return page.evaluate(() => {
    const education = document.querySelector('#education')
    const courses = education.querySelector('.academic__courses')
    const heading = courses.querySelector('#coursework-title')
    const art = getComputedStyle(courses, '::before')
    const upper = getComputedStyle(education, '::before')
    const sectionRect = education.getBoundingClientRect()
    const courseRect = courses.getBoundingClientRect()
    const headingRect = heading.getBoundingClientRect()
    const isManuscript = art.backgroundImage.includes('bamboo-manuscript.webp')
    const artTop = isManuscript ? courseRect.top + parseFloat(art.top) : null

    return {
      inSection: artTop === null ? null : artTop - sectionRect.top,
      fromHeading: artTop === null ? null : artTop - headingRect.top,
      sectionHeight: sectionRect.height,
      courseHeight: courseRect.height,
      image: art.backgroundImage,
      size: art.backgroundSize,
      position: art.position,
      pointer: art.pointerEvents,
      height: art.height,
      filter: art.filter,
      upper: {
        image: upper.backgroundImage, size: upper.backgroundSize,
        position: upper.backgroundPosition, top: upper.top,
      },
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
}

function assertStable(base, current, phone) {
  if (phone) {
    expect(Math.abs(current.inSection - base.inSection)).toBeLessThan(.25)
    expect(Math.abs(current.fromHeading - base.fromHeading)).toBeLessThan(.25)
    expect(current.image).toBe(base.image)
    expect(current.size).toBe('contain')
    expect(current.position).toBe('absolute')
    expect(current.pointer).toBe('none')
    expect(current.height).toBe('340px')
    expect(current.filter).toBe(base.filter)
  } else {
    expect(current.image).not.toContain('bamboo-manuscript.webp')
  }
  expect(current.upper).toEqual(base.upper)
  expect(current.overflow).toBe(0)
}

for (const viewport of [{ width: 320, height: 670 }, { width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  const phone = viewport.width < 721
  for (const theme of ['light', 'dark']) {
    test.describe(`bamboo anchor ${viewport.width} ${theme}`, () => {
      test.use({ viewport, colorScheme: theme, reducedMotion: 'reduce', hasTouch: phone, isMobile: phone })
      test('expanding and closing every course leaves the artwork in document coordinates', async ({ page }) => {
        await page.goto('/#education')
        await page.evaluate(() => document.fonts.ready)
        const education = page.locator('#education')
        const coursework = education.getByRole('region', { name: 'Relevant Coursework', exact: true })
        await coursework.scrollIntoViewIfNeeded()
        await expect(education).toHaveAttribute('data-art-ready', '')
        const buttons = coursework.getByRole('button')
        await expect(buttons.locator('span:first-child')).toHaveText(codes)
        const baseline = await measure(page)
        expect(baseline.upper.image).toContain('scholar-treasures.webp')
        if (phone) {
          expect(baseline.image).toContain('bamboo-manuscript.webp')
          expect(baseline.inSection).toBeGreaterThan(0)
          expect(baseline.fromHeading).toBeGreaterThan(0)
          if (theme === 'dark') {
            expect(baseline.filter).toContain('bamboo-paper-cutout')
            expect(baseline.filter).not.toContain('invert(')
            expect(baseline.filter).not.toContain('hue-rotate(')
          } else {
            expect(baseline.filter).toBe('saturate(0.88)')
          }
        }
        assertStable(baseline, baseline, phone)

        for (const code of codes) {
          const button = buttons.filter({ hasText: code })
          const summary = button.locator('..').locator('.coursework__summary')
          await expect(button).toHaveAttribute('aria-expanded', 'false')
          if (phone) await button.tap()
          else await button.focus()
          await expect(button).toHaveAttribute('aria-expanded', 'true')
          await expect(summary).toHaveClass(/--open/)
          await expect.poll(() => summary.evaluate(el => el.clientHeight)).toBeGreaterThan(20)
          const opened = await measure(page)
          expect(opened.courseHeight).toBeGreaterThan(baseline.courseHeight)
          if (phone) expect(opened.sectionHeight).toBeGreaterThan(baseline.sectionHeight)
          assertStable(baseline, opened, phone)

          if (phone) await button.tap()
          else await button.press('Enter')
          await expect(button).toHaveAttribute('aria-expanded', 'false')
          await expect.poll(() => summary.evaluate(el => el.clientHeight)).toBe(0)
          assertStable(baseline, await measure(page), phone)
          // As with a finger tapping the surrounding paper, release focus
          // before independently testing the next touch-controlled row.
          if (phone) await coursework.getByRole('heading').tap()
        }
      })
    })
  }
}
