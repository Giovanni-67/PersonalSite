import { test, expect } from '@playwright/test'

for (const [project, index] of [['SLO Opportunities', 3], ['Rewind', 4], ['Exam Registration System', 1]]) {
  test(project + ' expands its painting to the fullscreen study', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#work')
    const wall = page.locator('.work-wall')
    await expect(wall).toHaveAttribute('data-ready', 'true')
    for (let i = 0; i < index; i++) {
      await wall.press('ArrowRight')
      await expect(wall.locator('canvas')).toHaveAttribute('data-position', (i + 1).toFixed(4))
    }
    await expect(page.locator('#work h3')).toHaveText(project)
    const position = await wall.locator('.work-poster').evaluate(node => getComputedStyle(node).backgroundPosition)
    await wall.click()
    const stage = page.locator('.project-zoom-stage')
    const overlay = stage.locator('.project-zoom-image')
    await expect(overlay).toHaveCSS('background-position', position)
    await overlay.evaluate(node => node.getAnimations()[0].finish())
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveAccessibleName(project)
    await expect(stage).toHaveCount(0)
    await expect(dialog.locator('.detail-image')).toHaveCount(0)
    await expect(dialog.locator('.study-landscape .scroll-scene')).toHaveCSS('background-position', position)
    expect(await dialog.locator('.study-landscape').boundingBox()).toEqual({ x: 0, y: 0, width: 1440, height: 900 })
  })
}

test('carousel keyboard selection opens a project and preserves browser history', async ({ page }) => {
  await page.goto('/#work')
  const wall = page.getByRole('group', {name:'Project scrolls'})
  await wall.press('ArrowRight')
  await expect(wall.locator('canvas')).toHaveAttribute('data-position', '1.0000')
  await wall.press('ArrowRight')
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
  // The exit animation requires a rendered sheet behind the restored dialog.
  await expect(page.locator('.work-wall')).toHaveAttribute('data-ready', 'true')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveAttribute('data-crumpling', 'true')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
