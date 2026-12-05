import { test, expect } from '@playwright/test'

for (const project of ['SLO Opportunities', 'Rewind', 'Exam Registration System']) {
  test(`${project} shows one whole photo at the fullscreen peak`, async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 1300 })
    await page.goto('/#work')
    await expect(page.locator('.site-loader')).toBeHidden()
    const card = page.getByRole('button', { name: `View ${project}`, exact: true })
    await card.scrollIntoViewIfNeeded()
    await expect.poll(() => card.locator('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0)
    await card.click()
    const stage = page.locator('.project-zoom-stage')
    const overlay = stage.locator('.project-zoom-image')
    await expect(stage).toBeVisible()
    await expect(card.locator('img')).toBeHidden()
    await stage.evaluate(node => {
      for (const animation of node.getAnimations({ subtree: true })) {
        animation.pause()
        animation.currentTime = animation.effect.getTiming().duration
      }
    })
    const peak = await overlay.boundingBox()
    const bitmap = await overlay.locator('img').boundingBox()
    expect(await stage.boundingBox()).toEqual({ x: 0, y: 0, width: 2560, height: 1300 })
    await expect(stage.locator('.project-zoom-matte')).toHaveCSS('opacity', '1')
    expect(Math.abs(peak.x + peak.width / 2 - 1280)).toBeLessThan(1)
    expect(Math.abs(peak.y + peak.height / 2 - 650)).toBeLessThan(1)
    expect(Math.max(peak.width / 2560, peak.height / 1300)).toBeCloseTo(1, 3)
    for (const axis of ['x', 'y', 'width', 'height']) expect(bitmap[axis]).toBeCloseTo(peak[axis], 1)
    await overlay.evaluate(node => node.getAnimations()[0].finish())
    await expect(page.getByRole('dialog').getByRole('heading', { name: project })).toBeVisible()
    await stage.evaluate(node => {
      for (const animation of node.getAnimations({ subtree: true })) {
        if (animation.playState !== 'running') continue
        animation.pause()
        animation.currentTime = animation.effect.getTiming().duration
      }
    })
    const settled = await overlay.locator('img').boundingBox()
    expect(settled.width).toBeLessThan(bitmap.width)
    expect(settled.height).toBeLessThan(bitmap.height)
    await overlay.evaluate(node => node.getAnimations().at(-1).finish())
    await expect(stage).toHaveCount(0)
    await expect(page.locator('.detail-image')).toBeVisible()
  })
}

test('depth window moves opposite the pointer and project history works', async ({ page }) => {
  await page.goto('/#work')
  await expect(page.locator('.site-loader')).toBeHidden()
  const media = page.locator('.gallery-media').nth(2)
  await media.scrollIntoViewIfNeeded()
  await expect(media.locator('canvas')).toHaveCount(0)
  const image = media.locator('.depth-window img')
  await expect(media.locator('.gallery-open')).toHaveCount(0)
  await media.hover()
  const box = await media.boundingBox()
  await page.mouse.move(box.x + box.width * .7, box.y + box.height * .6, { steps: 8 })
  await expect.poll(() => image.evaluate(e => new DOMMatrix(getComputedStyle(e).transform).m41)).toBeLessThan(-1)
  expect((await media.boundingBox()).width).toBe(box.width)
  await page.mouse.move(0, 0)
  await expect.poll(() => image.evaluate(e => Math.abs(new DOMMatrix(getComputedStyle(e).transform).m41))).toBeLessThan(.01)
  await media.click()
  await expect(page).toHaveURL(/#project\/minecraft$/)
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect.poll(async () => Math.round((await dialog.boundingBox()).width)).toBe(1440)
  await expect.poll(async () => Math.round((await dialog.boundingBox()).height)).toBe(900)
  await page.goBack()
  await expect(dialog).toHaveCount(0)
  await page.goForward()
  await expect(dialog).toBeVisible()
  await page.reload()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveAttribute('data-crumpling', 'true')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
