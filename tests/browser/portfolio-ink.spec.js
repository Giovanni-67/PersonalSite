import { test, expect } from '@playwright/test'

test('the project and skill selectors keep translucent surfaces in both themes', async ({ page }) => {
  await page.goto('/#work')
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme)
      await page.locator('.theme-switch').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    for (const id of ['work', 'skills']) {
      const trigger = page.locator('#' + id + ' [role=combobox]')
      await page.locator('#' + id).evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
      await expect(trigger).toHaveAttribute('data-glass-tone', theme)
      await expect(trigger).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await trigger.click()
      const menu = page.locator('[data-glass-popup][data-open]')
      await expect(menu).toHaveAttribute('data-glass-tone', theme)
      await expect(menu).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      await expect(menu.getByRole('option').first()).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
    }
  }
})

test('Exam Registration keeps its painted lanterns and catches them in one row', async ({page}) => {
  await page.goto('/#skills')
  const field = page.locator('#skills .lanterns')
  const python = field.locator('[aria-label="Python"] canvas')
  await expect(python).toHaveAttribute('data-painted', 'true')
  await page.locator('#skills [role=combobox]').click()
  await page.getByRole('option', {name: 'Exam Registration System'}).click()
  await expect(page.locator('.departures canvas').first()).toBeVisible()
  await expect(python).toBeInViewport()
  await expect(page.locator('#skills [data-catching]')).toHaveCount(0)
  await expect(field.locator('span')).toHaveText(['Python', 'Flask', 'PostgreSQL', 'SQL'])
  await expect(field.locator('.project-cord')).toBeVisible()
  const lamps = field.locator('canvas[data-painted]')
  await expect(lamps).toHaveCount(4)
  const tops = await lamps.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top))
  expect(Math.max(...tops) - Math.min(...tops)).toBeLessThan(45)
})

test('brush titles have distinct capital forms and the banner remains clickable in a gust', async ({page}) => {
  await page.goto('/#work')
  const title = page.locator('#work-title')
  await expect(title).toHaveText('Entrepreneurial Experience')
  await expect(page.locator('#coursework-title')).toHaveText('Relevant Coursework')
  const caps = await title.evaluate(async el => {
    await document.fonts.ready
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.font = '72px ' + getComputedStyle(el).fontFamily
    const ascent = letter => ctx.measureText(letter).actualBoundingBoxAscent
    // The lowercase l has a tall ascender. The uppercase L has a broad foot.
    return ctx.measureText('L').width > ctx.measureText('l').width &&
      [...'ACEPS'].every(letter => ascent(letter) > ascent(letter.toLowerCase()))
  })
  expect(caps).toBe(true)
  const wall = page.locator('.work-wall[data-ready=true]')
  await expect(wall).toBeVisible()
  const box = await wall.boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  const snapshot = () => wall.locator('canvas').evaluate(el => {
    const ctx = document.createElement('canvas').getContext('2d')
    return [0.1, 0.5, 0.9].map(center => {
      ctx.clearRect(0, 0, 300, 150)
      ctx.drawImage(el, (center - 0.06) * el.width, el.height / 2, el.width * 0.12, el.height / 2, 0, 0, 300, 150)
      return ctx.canvas.toDataURL()
    })
  })
  await page.waitForFunction(() => [...document.images].filter(img => img.closest('.work-wall')).every(img => img.complete))
  const before = await snapshot()
  for (const index of [0, 2, 1]) {
    await page.mouse.move(x + (index - 1) * box.width * 0.4, y)
    await expect.poll(async () => (await snapshot()).map((value, i) => value !== before[i]))
      .toEqual([0, 1, 2].map(i => i === index))
  }
  await page.mouse.click(x, y)
  await expect(page.getByRole('dialog')).toHaveAccessibleName(/Newton/)
})

test('stationary dropdowns repaint the glass after changing themes', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('portfolio-theme-choice', 'light'))
  await page.goto('/#work')
  for (const id of ['work', 'skills']) {
    await page.locator('#' + id).evaluate(el => el.scrollIntoView({behavior: 'instant'}))
    const control = page.locator('#' + id + ' [role=combobox]')
    await expect(control).toHaveAttribute('data-glass-ready', '')
    const brightness = () => control.evaluate(el => {
      const canvas = el.querySelector('canvas')
      const rect = canvas.getBoundingClientRect(), host = el.getBoundingClientRect()
      const x = canvas.width * (host.x + host.width * .8 - rect.x) / rect.width
      const y = canvas.height * (host.y + host.height / 2 - rect.y) / rect.height
      const [r, g, b, a] = canvas.getContext('2d').getImageData(x, y, 1, 1).data
      return a ? (r + g + b) / 3 : NaN
    })
    await expect.poll(brightness).toBeGreaterThan(150)
    await page.locator('.theme-switch').click()
    await expect.poll(brightness).toBeLessThan(100)
    await page.locator('.theme-switch').click()
    await expect.poll(brightness).toBeGreaterThan(150)
  }
})

test('closing a study immediately restores the selected scroll and focus', async ({page}) => {
  await page.goto('/#work')
  const wall = page.locator('.work-wall[data-ready=true]')
  await wall.press('ArrowRight')
  await expect(page.locator('.work-selected h3')).toHaveText('Exam Registration System')
  await wall.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toHaveAccessibleName('Exam Registration System')
  await dialog.evaluate(el => {
    el.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true}))
    if (el.open) throw new Error('Escape left the dialog open waiting for animation')
  })
  await page.keyboard.press('Escape')
  const alpha = () => wall.locator('canvas').evaluate(el => {
    const ctx = document.createElement('canvas').getContext('2d')
    ctx.drawImage(el, 0, 0, 100, 100)
    return ctx.getImageData(50, 50, 1, 1).data[3]
  })
  await expect(dialog).toHaveCount(0)
  await expect.poll(alpha).toBe(255)
  await expect(wall).toBeFocused()
  await expect(page.locator('.work-selected h3')).toHaveText('Exam Registration System')
})
