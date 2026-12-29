import { mountContours } from './contour-fixture'
import { test, expect } from '@playwright/test'

test('offscreen scenes and settled contours stop drawing, then wake on input', async ({ page }) => {
  await page.addInitScript(() => {
    window.sceneDraws = {}
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      const gl = get.call(this, type, options)
      if (gl && /webgl/.test(type) && !gl.__counted) {
        gl.__counted = true
        for (const method of ['drawArrays', 'drawElements']) {
          const draw = gl[method].bind(gl)
          gl[method] = (...args) => {
            const name = this.classList.contains('contour-background')
              ? (this.closest('dialog') ? 'detail' : 'background')
              : this.classList.contains('terrain-view') ? 'hero'
              : this.closest('.work-wall') ? 'projects' : 'glass'
            window.sceneDraws[name] = (window.sceneDraws[name] || 0) + 1
            return draw(...args)
          }
        }
      }
      return gl
    }
  })
  await page.goto('/#education')
  await mountContours(page)
  await expect(page.locator('.site-loader')).toBeHidden()
  await page.locator('#education').scrollIntoViewIfNeeded()
  await page.waitForTimeout(3300)
  await page.evaluate(() => { window.sceneDraws = {} })
  await page.waitForTimeout(600)
  const idle = await page.evaluate(() => window.sceneDraws)
  for (const name of ['background', 'hero', 'projects']) expect(idle[name] || 0, name).toBe(0)

  await page.mouse.click(1100, 700)
  await expect.poll(() => page.evaluate(() => window.sceneDraws.background || 0)).toBeGreaterThan(0)
  await page.waitForTimeout(3100)
  await page.evaluate(() => { window.sceneDraws = {} })
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => window.sceneDraws.background || 0)).toBe(0)

  await page.evaluate(() => { location.hash = '#project/newton' })
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await mountContours(page, true)
  await expect(page.locator('.nav-shell--matte')).toHaveCount(0)
  await page.waitForTimeout(400)
  await page.evaluate(() => { window.sceneDraws = {} })
  await page.mouse.click(1100, 700)
  await expect.poll(() => page.evaluate(() => window.sceneDraws.detail || 0)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.sceneDraws.background || 0)).toBe(0)
  // Exercise the real closing animation and remount of the resting header.
  await dialog.getByRole('button', { name: 'Back To Projects' }).click()
  await expect(dialog).toHaveCount(0, { timeout: 15000 })
  await expect(page.locator('.nav-shell--matte')).toBeVisible()
  await expect(page.locator('.nav-shell--matte canvas')).toHaveCount(0)
  await page.mouse.click(1100, 700)
  await expect.poll(() => page.evaluate(() => window.sceneDraws.background || 0)).toBeGreaterThan(0)
  await page.screenshot({ path: '.local/render-lifecycle.png' })
})
