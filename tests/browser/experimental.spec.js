import { chooseProject, navigate } from './controls'
import { test, expect } from '@playwright/test'

// Keep CSS viewport dimensions while reducing software WebGL fill cost.
if (process.env.CI) test.use({ deviceScaleFactor: 0.5 })

test('courtyard loads without rendering errors and all projects expand and return focus', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('/')
  await expect(page.locator('#top')).toHaveAttribute('data-scene-ready', 'true', { timeout: 30000 })
  await expect(page.locator('.site-loader')).toBeHidden()
  await expect(page.locator('.terrain-view')).toBeVisible()
  await page.getByRole('link', {name:'Skip to About'}).press('Enter')
  await navigate(page, 'Work')
  const wall = page.getByRole('group', {name:'Project scrolls'})
  await expect(wall).toBeInViewport()
  for (let index = 0; index < 6; index++) {
    const title = await chooseProject(page, index)
    await expect(page.locator('#work .work-selected h3')).toHaveText(title)
    const button = page.getByRole('link', {name:/^Click to view .+/})
    await button.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('li').first()).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Back To Projects' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(button).toBeFocused()
  }
  expect(errors).toEqual([])
})

for (const viewport of [{ width: 390, height: 844 }, { width: 900, height: 700 }]) {
  test(`gallery is usable at ${viewport.width} with keyboard and reduced motion`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('.site-loader')).toBeHidden()
    await expect(page.getByText('The tools I work with, the directions that interest me, and the languages I speak.')).toHaveCount(0)
    const button = page.getByRole('group', {name:'Project scrolls'})
    for (const key of ['Home', 'End']) {
      await button.press(key)
      await button.scrollIntoViewIfNeeded(); await button.focus(); await button.press('Enter')
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      expect(await dialog.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
      await dialog.getByRole('button', { name: 'Back To Projects' }).click()
      await expect(dialog).toHaveCount(0)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  })
}
