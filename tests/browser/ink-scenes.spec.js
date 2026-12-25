import { test, expect } from '@playwright/test'

test('each section keeps its own painting across themes', async ({ page }) => {
  await page.goto('/#work')
  const art = [
    ['#about .painting.ink', null, 'ink-'],
    ['#work', '::before', 'workshop.'],
    ['#experience .river', '::before', 'panorama-'],
    ['#education', '::before', 'academy.'],
    ['#skills', '::before', 'bamboo.'],
  ]
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('.theme-switch').click()
    for (const [selector, pseudo, file] of art) {
      const painting = page.locator(selector)
      await painting.scrollIntoViewIfNeeded()
      await expect.poll(() => painting.evaluate((el, part) =>
        getComputedStyle(el, part).backgroundImage, pseudo)).toContain('/assets/ink/' + file)
    }
  }
})

test('About keeps the mountain print intact under the pointer in both themes', async ({page}) => {
  await page.goto('/#about')
  const art = page.locator('#about .painting.ink')
  await art.scrollIntoViewIfNeeded()
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('.theme-switch').click()
    await expect(art).toHaveCSS('background-image', new RegExp('ink-' + theme + '.webp'))
    const box = await art.boundingBox()
    await page.mouse.move(box.x + box.width * .75, box.y + box.height * .45)
    await page.mouse.move(box.x + box.width * .8, box.y + box.height * .55, {steps: 8})
    await expect(page.locator('#about canvas.painting')).toHaveCount(0)
    await expect(art).toHaveCSS('background-image', new RegExp('ink-' + theme + '.webp'))
  }
})

test('the three monks shift in place and the skiff leaves the splash behind', async ({page}) => {
  await page.goto('/#about')
  const seek = (scene, time) => scene.evaluate((el, ms) => {
    for (const animation of el.getAnimations({subtree:true})) {
      animation.pause()
      animation.currentTime = ms
    }
  }, time)
  const monks = page.locator('#about .ink-trail')
  const poses = (group = '.waiting') => monks.locator(group + ' .monk-sprite').evaluateAll(
    nodes => nodes.map(node => getComputedStyle(node).transform)
  )
  await seek(monks, 20000)
  await expect(monks.locator('.pair')).toHaveCSS('opacity', '1')
  const stride = await poses('.pair')
  expect(stride).toHaveLength(2)
  await seek(monks, 20660)
  expect(await poses('.pair')).not.toEqual(stride)
  await seek(monks, 21320)
  expect(await poses('.pair')).toEqual(stride)
  // Sample inside a frame, away from the exact step boundary of the staggered blue monk.
  await seek(monks, 35050)
  await expect(monks.locator('.waiting')).toHaveCSS('opacity', '1')
  const before = await poses()
  expect(before).toHaveLength(3)
  await seek(monks, 36400)
  expect((await poses()).map((p, i) => p !== before[i])).toEqual([true,true,true])
  await seek(monks, 38650)
  expect(await poses()).toEqual(before)
  const boat = page.locator('.boat-tale')
  await boat.scrollIntoViewIfNeeded()
  await seek(boat, 5750)
  const skiff = boat.locator('.skiff')
  const position = async () => (await skiff.boundingBox()).x
  const splash = boat.locator('.sword-ring').first()
  const center = async () => { const r = await splash.boundingBox(); return r.x + r.width / 2 }
  const start = await position(), drop = await center()
  await expect(splash).toHaveCSS('opacity', '0.95')
  await seek(boat, 7600)
  expect(await center()).toBeCloseTo(drop, 1)
  await seek(boat, 17000)
  expect(await position()).toBeGreaterThan(start + 60)
  await expect(skiff.locator('.boat-notch')).toHaveCSS('opacity', '1')
  await expect(skiff.locator('.lost-sword')).toHaveCSS('opacity', '0')
})

test('lanterns show all names and selecting one identifies its project', async ({ page }) => {
  await page.goto('/#skills')
  const names = page.locator('.lanterns button span')
  await expect(names).toHaveCount(28)
  expect(
    await names.evaluateAll((items) =>
      items.every((el) => getComputedStyle(el).opacity === '1' && el.scrollWidth <= el.clientWidth + 1),
    ),
  ).toBe(true)
  const qwen = page.locator('.lanterns button[aria-label="Qwen"]')
  await qwen.focus()
  await page.keyboard.press('Enter')
  await expect(qwen).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#skills output')).toContainText('Newton')
  await page.getByRole('button', { name: 'List', exact: true }).click()
  await expect(page.locator('.skill-inventory')).toHaveCSS('opacity', '1')
  await page.getByRole('button', { name: 'Lanterns', exact: true }).click()
  await expect(qwen).toHaveAttribute('aria-pressed', 'false')
  await page.locator('.theme-switch').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('a dragged lantern swings independently of its label without selecting it', async ({ page }) => {
  await page.goto('/#skills')
  const button = page.locator('.lanterns button[aria-label="Python"]')
  await button.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.evaluate(() => document.fonts.ready)
  const center = async (locator) => {
    const box = await locator.boundingBox()
    return box.x + box.width / 2
  }
  const lamp = button.locator('canvas')
  const label = button.locator('span')
  const start = await center(label)
  const { y, height } = await lamp.boundingBox()
  await page.mouse.move(start, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(start + 90, y + height / 2, { steps: 5 })
  await expect.poll(() => center(lamp)).toBeGreaterThan(start + 18)
  expect(await center(label)).toBeCloseTo(start, 0)
  await page.mouse.up()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => center(lamp)).toBeLessThan(start + 12)
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
})

for (const width of [390, 1440]) {
  test(`lanterns fall over the list and reattach after rapid switching at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#skills')
    const stage = page.locator('#skills .gravity-stage')
    const list = page.getByRole('button', { name: 'List', exact: true })
    const hang = page.getByRole('button', { name: 'Lanterns', exact: true })
    await expect(stage).toHaveAttribute('data-phase', 'hang')
    await page.evaluate(() => document.fonts.ready)
    if (width === 390) {
      for (let i = 0; i < 3; i++) {
        await list.click()
        await expect(stage).toHaveAttribute('data-phase', 'list')
        await expect(stage.locator('.lanterns')).toBeHidden()
        await expect(stage.locator('.skill-inventory__row').last()).toBeVisible()
        await hang.click()
        await expect(stage).toHaveAttribute('data-phase', 'hang')
        await expect(stage.locator('.lanterns button')).toHaveCount(28)
        await expect(stage.locator('.skill-inventory')).toBeHidden()
      }
      return
    }
    const initial = await stage.boundingBox()
    const lamp = stage.locator('.lanterns canvas').first()
    const top = (await lamp.boundingBox()).y
    await list.click()
    await expect(stage).toHaveAttribute('data-phase', 'fall')
    await page.waitForFunction(
      () => {
        const rows = document.querySelectorAll('#skills .skill-inventory__row')
        return Number(rows[0].style.opacity) > 0.2 && Number(rows[3].style.opacity) === 0
      },
      null,
      { timeout: 2000 },
    )
    expect((await lamp.boundingBox()).y).toBeGreaterThan(top + 25)
    await expect(stage).toHaveAttribute('data-phase', 'list')
    await expect(lamp).toBeHidden()
    await expect(stage.locator('.skill-inventory__row').last()).toHaveCSS('opacity', '1')
    expect(await stage.boundingBox()).toEqual(initial)
    await hang.click()
    await expect(stage).toHaveAttribute('data-phase', 'lift')
    expect((await lamp.boundingBox()).y).toBeGreaterThan(900)
    await expect.poll(async () => (await lamp.boundingBox()).y).toBeLessThan(850)
    await expect(stage).toHaveAttribute('data-phase', 'lift')
    await list.click()
    await hang.click()
    const liftStart = await page.evaluate(() => performance.now())
    await expect(stage).toHaveAttribute('data-phase', 'hang')
    expect(await page.evaluate(() => performance.now()) - liftStart).toBeGreaterThan(1800)
    await expect(stage.locator('.lanterns canvas')).toHaveCount(28)
    await expect(lamp).toBeVisible()
    expect(Math.abs((await lamp.boundingBox()).y - top)).toBeLessThan(14)
    expect(await stage.boundingBox()).toEqual(initial)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await list.click()
    expect(await stage.getAttribute('data-phase')).toBe('list')
    await hang.click()
    expect(await stage.getAttribute('data-phase')).toBe('hang')
  })
}
for (const theme of ['light', 'dark']) {
  test(`ripples reach both sides of the reflection without painting the bank in ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript((t) => localStorage.setItem('portfolio-theme-choice', t), theme)
    await page.goto('/#contact')
    const lake = page.locator('canvas.lake')
    const read = () =>
      lake.evaluate((el) => {
        const sum = (x, y, w, h) =>
          el
            .getContext('2d')
            .getImageData(el.width * x, el.height * y, el.width * w, el.height * h)
            .data.reduce((a, b) => a + b, 0)
        return [sum(0.86, 0.56, 0.1, 0.1), sum(0.85, 0.8, 0.05, 0.09), sum(0.9, 0.8, 0.05, 0.09)]
      })
    await expect.poll(async () => (await read())[0]).toBeGreaterThan(0)
    const base = await read(),
      r = await lake.boundingBox()
    await page.mouse.move(r.x + r.width * 0.9, r.y + r.height * 0.61)
    await page.mouse.move(r.x + r.width * 0.9, r.y + r.height * 0.835)
    await expect.poll(async () => (await read()).map((n, i) => n !== base[i])).toEqual([false, true, true])
    await expect.poll(read).toEqual(base)
  })
}

test('the background stories pause out of view and respect motion changes', async ({ page }) => {
  await page.goto('/#about')
  const scenes = page.locator('.ink-life')
  await expect(scenes).toHaveCount(5)
  for (const id of ['about', 'work', 'experience', 'education', 'contact']) {
    const scene = page.locator('#' + id + ' .ink-life')
    await scene.evaluate(el => el.scrollIntoView({behavior: 'instant', block: 'center'}))
    if (id === 'experience') {
      await page.getByRole('tablist', { name: 'Experience timeline' }).getByRole('tab').last().click()
      await expect(page.locator('#career-detail')).toContainText('CSAI')
      await expect(scene.locator('.river-tiger')).toBeInViewport({ ratio: .95 })
      await expect(scene.locator('.ink-dragon')).toHaveCount(0)
    }
    await expect(scene).toHaveCSS('pointer-events', 'none')
    await expect(scene).toHaveAttribute('aria-hidden', 'true')
    await expect.poll(() => scene.evaluate(el =>
      el.getAnimations({ subtree: true }).some(a => a.playState === 'running')
    )).toBe(true)
  }
  await expect.poll(() => page.locator('#about .ink-life').evaluate(el =>
    el.getAnimations({ subtree: true }).every(a => a.playState === 'paused')
  )).toBe(true)
  await page.emulateMedia({reducedMotion: 'reduce'})
  await expect(page.locator('.ink-life:visible')).toHaveCount(0)
  await page.emulateMedia({reducedMotion: 'no-preference'})
  await page.locator('#experience .handscroll').evaluate(el => el.scrollIntoView({behavior: 'instant', block: 'center'}))
  const tail = page.locator('#experience .tiger-tail')
  const pose = () => tail.evaluate(el => getComputedStyle(el).transform)
  const initial = await pose()
  await expect.poll(pose).not.toBe(initial)
})

for (const width of [320, 1440]) {
  test(`Experience changes the painted scene with the selected entry at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#experience')
    const tabs = page.getByRole('tablist', { name: 'Experience timeline' }).getByRole('tab')
    const painting = page.locator('#experience .river')
    const story = painting.locator('.ink-river > *')
    await expect(tabs).toHaveCount(4)
    await tabs.first().focus()
    for (const [index, name] of ['lotus-tale', 'stump-tale', 'river-panda', 'river-tiger'].entries()) {
      if (index) await page.keyboard.press('ArrowRight')
      await expect(tabs.nth(index)).toHaveAttribute('aria-selected', 'true')
      await expect(story).toHaveCount(1)
      await expect(story).toHaveClass(name)
      await painting.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)))
      await expect(story).toBeInViewport({ ratio: .95 })
    }
    await expect(page.getByRole('button', { name: 'Next experience' })).toBeDisabled()
    await page.keyboard.press('Home')
    await expect(story).toHaveClass('lotus-tale')
  })
}

test('Experience artwork identity survives reordering and removing a timeline entry', async ({ page }) => {
  // Change the experience list before the real application imports it: no new
  // test-only app or props. The surviving organizations must keep their art.
  await page.route('**/src/data/portfolio.js*', async route => {
    const response = await route.fetch()
    const body = await response.text()
    await route.fulfill({ response, body: body + '\nexperience.splice(0, experience.length, ...["CSAI Club, Cal Poly", "theCoderSchool", "Hack Club"].map(organization => experience.find(entry => entry.organization === organization)));\n' })
  })
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto('/#experience')
  const tabs = page.getByRole('tablist', { name: 'Experience timeline' }).getByRole('tab')
  const painting = page.locator('#experience .river')
  const story = painting.locator('.ink-river > *')
  await expect(tabs).toHaveCount(3)
  for (const [org, scene, progress] of [
    ['CSAI Club, Cal Poly', 'river-tiger', .75],
    ['theCoderSchool', 'stump-tale', .25],
    ['Hack Club', 'river-panda', .5],
  ]) {
    const tab = tabs.filter({ hasText: org })
    await tab.click()
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('tabpanel')).toContainText(org)
    await expect(story).toHaveClass(scene, { timeout: 3000 })
    await expect(story).toHaveCount(1)
    await expect.poll(() => painting.evaluate(el => Number(el.style.getPropertyValue('--progress')))).toBe(progress)
    await painting.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)))
    await expect(story).toBeInViewport({ ratio: .95 })
  }
})
