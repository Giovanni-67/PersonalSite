import { test, expect } from '@playwright/test'

test('the project and skill selectors keep opaque matte surfaces in both themes', async ({ page }) => {
  await page.goto('/#work')
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme)
      await page.locator('.theme-switch').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    for (const id of ['work', 'skills']) {
      const trigger = page.locator('#' + id + ' [role=combobox]')
      await page.locator('#' + id).evaluate(el => el.scrollIntoView({ behavior: 'instant' }))
      const surface = await trigger.evaluate(el=>({background:getComputedStyle(el).backgroundColor,blur:getComputedStyle(el).backdropFilter}))
      expect(surface.background).toMatch(/^rgb\(/)
      expect(surface.blur).toBe('none')
      await expect(trigger.locator('canvas')).toHaveCount(0)
      await trigger.click()
      const menu = page.locator('.portfolio-options[data-open]')
      await expect(menu).toBeVisible()
      expect(await menu.evaluate(el=>getComputedStyle(el).backgroundColor)).toMatch(/^rgb\(/)
      await expect(menu.locator('canvas')).toHaveCount(0)
      await expect(menu.getByRole('option').first()).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(trigger).toBeFocused()
    }
  }
})

test('Exam Registration filter retains real painted marks in their source groups',async({page})=>{
  await page.goto('/#skills')
  const section=page.locator('#skills')
  await section.getByRole('button',{name:'Lanterns',exact:true}).click()
  await expect(section.getByRole('button',{name:'Python'}).locator('canvas')).toHaveAttribute('data-painted','true')
  await section.getByRole('combobox',{name:'Skills by project'}).click()
  await page.getByRole('option',{name:'Exam Registration System'}).click()
  await expect(section.locator('.skill-group-heading')).toHaveText(['Programming and Web','Frameworks and Data','Tools and Platforms'])
  await expect(section.locator('.skill-lantern-label')).toHaveText(['Python','HTML/CSS','JavaScript','SQL','Flask','PostgreSQL','MySQL','Git','GitHub'])
  await expect(section.locator('.skill-lantern canvas[data-painted=true]')).toHaveCount(9)
  await expect(section.locator('.skill-gold-cord')).toHaveCount(3)
  await expect(section.locator('.departures canvas')).toHaveCount(0)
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

test('stationary dropdown surfaces update with changing themes', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('portfolio-theme-choice', 'light'))
  await page.goto('/#work')
  for(const id of ['work','skills']){
    await page.locator('#'+id).evaluate(el=>el.scrollIntoView({behavior:'instant'}))
    const control=page.locator('#'+id+' [role=combobox]')
    await expect(control).toBeVisible()
    const color=()=>control.evaluate(el=>getComputedStyle(el).backgroundColor)
    const light=await color()
    await page.locator('.theme-switch').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
    await expect.poll(color).not.toBe(light)
    await page.locator('.theme-switch').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme','light')
    await expect.poll(color).toBe(light)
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
