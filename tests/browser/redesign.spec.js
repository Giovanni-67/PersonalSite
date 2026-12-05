import { test, expect } from '@playwright/test'

for (const project of ['SLO Opportunities', 'Rewind', 'Exam Registration System']) {
  test(`${project} shows one whole photo at the fullscreen peak`, async ({ page }) => {
    await page.setViewportSize({ width: 2560, height: 1300 })
    await page.goto('/#work')
    await expect(page.locator('.site-loader')).toBeHidden()
    await page.getByLabel('Select a project').selectOption({ label: project })
    await expect(page.locator('#work h3')).toHaveText(project)
    const photo = page.locator('.work-poster')
    await expect.poll(() => photo.evaluate(image => image.complete && image.naturalWidth)).toBeTruthy()
    await page.getByRole('link', { name: 'Explore project' }).click()
    const stage = page.locator('.project-zoom-stage')
    const overlay = stage.locator('.project-zoom-image')
    await expect(stage).toBeVisible()
    await expect(photo).toBeHidden()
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

test('carousel keyboard selection opens a project and preserves browser history', async ({ page }) => {
  await page.goto('/#work')
  const wall = page.getByRole('group', {name:'Project photographs'})
  await page.getByLabel('Select a project').selectOption({label:'Minecraft Server Development'})
  await expect(page.locator('#work h3')).toHaveText('Minecraft Server Development')
  await wall.press('Enter')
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
