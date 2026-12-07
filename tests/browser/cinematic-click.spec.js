import { test, expect } from '@playwright/test'

test('startup is covered until the courtyard is ready and a resting click starts the encounter', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('.cinematic-video')
  await expect(hero).toHaveAttribute('data-state', 'intro')
  await expect(hero.locator('.courtyard-loading')).toBeVisible()
  await expect(hero).toHaveAttribute('data-scene-ready', 'true', { timeout: 30000 })
  await expect(hero.locator('.courtyard-loading')).toBeHidden()
  await expect(hero).toHaveAttribute('data-state', 'resting', { timeout: 20000 })
  await page.waitForTimeout(350)
  await hero.locator('.terrain-view').click({ position: { x: 80, y: 120 } })
  await expect(hero).toHaveAttribute('data-state', /loading|playing/)
})
