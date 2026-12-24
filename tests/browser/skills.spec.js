import { test, expect } from '@playwright/test'

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 375, height: 812 },
]) {
  test.describe(`skills at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test('defaults to the skills list for reduced motion without clipping or an extra divider', async ({
      page,
    }) => {
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/#skills')
      await page.evaluate(() => document.fonts.ready)
      await expect(page).toHaveURL(/#skills$/)
      const section = page.locator('#skills')
      await expect
        .poll(() => section.evaluate((element) => Math.abs(element.getBoundingClientRect().top)))
        .toBeLessThan(1)
      await expect(section.getByRole('button', { name: 'List', exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      await expect(section.locator('.mark-list img')).toHaveCount(28)
      await expect(section.locator('.skill-map, .skill-filters')).toHaveCount(0)
      await expect(section).toContainText('System design')
      await expect(section).not.toContainText('Systems and networking')
      expect(
        await page.locator('#contact').evaluate((element) => getComputedStyle(element, '::before').content),
      ).toBe('none')
      await expect(section.locator('h3')).toHaveText([
        'Programming & Web Languages',
        'Frameworks & Data',
        'Tools & Platforms',
        'Areas Of Interest',
      ])
      await expect(section).not.toContainText(
        /Concepts explored|Currently expanding|Binary trees|TCP sockets|Multithreading|race conditions/i,
      )
      await expect(section.locator('.spoken-language-list')).toHaveCount(0)

      for (const group of await section.locator('.skill-inventory__row').all()) {
        await group.scrollIntoViewIfNeeded()
        await expect(group).toHaveCSS('opacity', '1')
        await expect(group).toHaveCSS('transform', 'none')
        await expect(group.locator('h3')).toBeInViewport()
        await expect(group.locator('.mark-list')).toBeInViewport()
        const box = await group.boundingBox()
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await section.scrollIntoViewIfNeeded()
      await page.screenshot({ path: `.local/skills-list-${viewport.width}.png` })
      expect(errors).toEqual([])
    })
  })
}

for (const width of [900, 1440]) {
  test(`project selection drops unrelated lanterns before catching the stack on one cord at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#skills')
    const root = page.locator('#skills')
    const field = root.locator('.lanterns')
    const filter = root.getByRole('combobox', { name: 'Skills by project' })
    const choose = async (name) => {
      await filter.click()
      await page.getByRole('listbox').getByRole('option', { name }).click()
    }
    await expect(root.getByText(/Gravity Chamber|Inspect technology/i)).toHaveCount(0)
    await expect(field.locator('button')).toHaveCount(28)
    await page.evaluate(() => document.fonts.ready)
    const java = field.getByRole('button', { name: 'Java', exact: true })
    await expect(java).toBeInViewport()
    // Record the retained lamp at selection, after the picker has opened.
    await java.evaluate(button => {
      document.addEventListener('pointerdown', () => {
        window.javaStart = button.querySelector('canvas').getBoundingClientRect().y
      }, true)
    })
    // Freeze the first flight and its delayed catch at creation, before the
    // browser can finish either animation between Playwright commands.
    await root.evaluate(section => {
      const animate = Element.prototype.animate
      const paused = []
      Element.prototype.animate = function(...args) {
        const animation = animate.apply(this, args)
        if (section.contains(this) && this.matches('.departures canvas, .lanterns button')) {
          animation.pause()
          paused.push(animation)
        }
        return animation
      }
      window.resumeDrop = () => {
        Element.prototype.animate = animate
        paused.forEach(animation => animation.play())
      }
    })
    await choose(/minecraft/i)
    const departing = root.locator('.departures canvas').first()
    await expect(departing).toBeVisible()
    // Sample the same flight even when software rendering skips frames.
    const distance = await departing.evaluate(canvas => {
      const flight = canvas.getAnimations()[0]
      const time = flight.currentTime
      const y = () => canvas.getBoundingClientRect().top
      flight.currentTime = 0
      const start = y()
      flight.currentTime = flight.effect.getTiming().duration / 2
      const delta = y() - start
      flight.currentTime = time
      return delta
    })
    expect(distance).toBeGreaterThan(12)
    const drift = await java.evaluate(button => {
      const hold = button.getAnimations().find(a => a.effect.getTiming().delay > 0)
      const time = hold.currentTime
      hold.currentTime = hold.effect.getTiming().delay / 2
      const delta = button.querySelector('canvas').getBoundingClientRect().y - window.javaStart
      hold.currentTime = time
      return Math.abs(delta)
    })
    await page.evaluate(() => window.resumeDrop())
    expect(drift).toBeLessThan(20)
    await expect(root.locator('[data-catching]')).toHaveCount(0)
    await expect(root.locator('.project-cord')).toHaveCount(1)
    const overflow = await field.evaluate(el => {
      const pivot = el.querySelector('button:last-child .pendant')
      const saved = pivot.style.transform
      pivot.style.transform = 'rotate(-10deg)'
      const extra = el.parentElement.scrollWidth - el.parentElement.clientWidth
      pivot.style.transform = saved
      return extra
    })
    expect(overflow).toBe(0)
    await expect(field.locator('span')).toHaveText(['Java', 'Velocity', 'Maven', 'Git', 'GitHub'])
    await expect(root.locator('.departures canvas,.skill-map')).toHaveCount(0)
    await field.getByRole('button', { name: 'GitHub' }).press('Enter')
    await expect(root.locator('output')).toContainText('Minecraft')
    await choose('All Skills')
    const stage = root.locator('.gravity-stage')
    await expect(stage).toHaveAttribute('data-phase', 'lift')
    const returning = field.locator('[aria-label="Python"] canvas')
    const launch = (await returning.boundingBox()).y
    expect(launch).toBeGreaterThan(900)
    await expect.poll(async () => (await returning.boundingBox()).y).toBeLessThan(launch - 50)
    await expect(stage).toHaveAttribute('data-phase', 'hang')
    await expect(field.locator('button')).toHaveCount(28)
    await choose(/newton/i)
    await expect(departing).toBeVisible()
    await choose(/redis/i)
    await expect(field.locator('span')).toHaveText(['Python', 'TCP sockets', 'Threading', 'JSON'])
    await root.getByRole('button', { name: 'List', exact: true }).click()
    await expect(stage).toHaveAttribute('data-phase', 'fall')
    await expect(filter).toContainText(/redis/i)
    await expect(stage).toHaveAttribute('data-phase', 'list')
    const items = root.locator('.mark-list button')
    await expect(items).toHaveText(['Python', 'TCP sockets', 'Threading', 'JSON'])
    await choose(/Exam Registration/i)
    await expect(root.getByRole('button', { name: 'List', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(items).toHaveText(['Python', 'Flask', 'PostgreSQL', 'SQL'])
    await expect(items.first()).toBeVisible()
    await root.getByRole('button', { name: 'Lanterns' }).click()
    await expect(stage).toHaveAttribute('data-phase', 'lift')
    await expect(stage).toHaveAttribute('data-phase', 'hang')
    await expect(root.locator('output, .project-interests')).toHaveCount(0)
    await expect(field.locator('span')).toHaveText(['Python', 'Flask', 'PostgreSQL', 'SQL'])
    const lamp = field.locator('canvas').first()
    const origin = (await lamp.boundingBox()).y
    await root.getByRole('button', { name: 'List', exact: true }).click()
    await expect(stage).toHaveAttribute('data-phase', 'fall')
    await expect.poll(async () => (await lamp.boundingBox())?.y).toBeGreaterThan(origin + 35)
    await expect(stage).toHaveAttribute('data-phase', 'list')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await choose(/newton/i)
    await expect(items).toHaveCount(8)
    await expect(stage).toHaveAttribute('data-phase', 'list')
    await choose('All Skills')
    await expect(items).toHaveCount(28)
    await expect(stage).toHaveAttribute('data-phase', 'list')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  })
}

for (const width of [320, 390, 720]) {
  test('phone lanterns fit every filter and list collapses at ' + width, async ({page}) => {
    await page.setViewportSize({width, height: 844})
    await page.goto('/#skills')
    const picker = page.locator('#skills select')
    await expect(picker.locator('option')).toHaveCount(7)
    for (const index of [1,2,3,4,5,6,0]) {
      await picker.selectOption({index})
      const stage = page.locator('.gravity-stage')
      await expect(stage).toHaveAttribute('data-phase','hang')
      expect(await stage.evaluate(el=>{
        const bounds=el.getBoundingClientRect()
        const items=[...el.querySelectorAll('.lanterns button')]
        return items.length>0 && items.every(button=>{
          const box=button.querySelector("span").getBoundingClientRect()
          return box.left>=bounds.left-1 && box.right<=bounds.right+1 && box.bottom<=bounds.bottom+1
        })
      })).toBe(true)
    }
    await page.getByRole('button',{name:'List',exact:true}).click()
    await expect(page.locator('.gravity-stage')).toHaveAttribute('data-phase','list')
    expect(await page.evaluate(()=>document.querySelector('#contact-title').getBoundingClientRect().top-document.querySelector('.skill-inventory').getBoundingClientRect().bottom)).toBeLessThan(160)
  })
}
