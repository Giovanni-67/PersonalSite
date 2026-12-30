import { test, expect } from '@playwright/test'

test('skipping the courtyard during shader preparation cancels rendering without an uncaught error', async ({ page }) => {
  await page.addInitScript(() => {
    // Exercise the main-thread fallback where WebGL calls can be instrumented.
    delete HTMLCanvasElement.prototype.transferControlToOffscreen
    // Force the real Three.js fallback polling path and hold its first check
    // until the visitor has left the courtyard. No renderer or shader is faked.
    const getExtension = WebGL2RenderingContext.prototype.getExtension
    WebGL2RenderingContext.prototype.getExtension = function (name) {
      if (name === 'KHR_parallel_shader_compile' && this.canvas.classList?.contains('terrain-view')) return null
      return getExtension.call(this, name)
    }
    const nativeTimeout = window.setTimeout.bind(window)
    window.shaderRetirement = { pending: false, checked: false, deleted: 0, draws: 0, errors: [] }
    const gl = WebGL2RenderingContext.prototype
    for (const [name, count] of [['deleteProgram', 'deleted'], ['drawElements', 'draws'], ['drawArrays', 'draws'], ['drawElementsInstanced', 'draws'], ['drawArraysInstanced', 'draws']]) {
      const original = gl[name]
      gl[name] = function (...args) {
        if (this.canvas.classList?.contains('terrain-view')) window.shaderRetirement[count]++
        return original.apply(this, args)
      }
    }
    window.addEventListener('error', event => window.shaderRetirement.errors.push(event.message))
    window.setTimeout = (callback, delay, ...args) => {
      if (callback?.name === 'checkMaterialsReady' && !window.shaderRetirement.pending) {
        window.shaderRetirement.pending = true
        window.releaseShaderCheck = () => nativeTimeout(() => {
          try { callback(...args) }
          finally { window.shaderRetirement.checked = true }
        }, 0)
        return 0
      }
      return nativeTimeout(callback, delay, ...args)
    }
  })
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect.poll(() => page.evaluate(() => window.shaderRetirement.pending), { timeout: 30000 }).toBe(true)
  await expect(page.locator('.courtyard-scroll')).toHaveAttribute('data-state', 'intro')
  await page.locator('.skip-link').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.courtyard-scroll')).toHaveCount(0)
  await expect(page.locator('#about')).toBeFocused()
  const draws = await page.evaluate(() => window.shaderRetirement.draws)
  await page.evaluate(() => window.releaseShaderCheck())
  await expect.poll(() => page.evaluate(() => window.shaderRetirement.checked)).toBe(true)
  expect(await page.evaluate(() => window.shaderRetirement.errors)).toEqual([])
  await expect.poll(() => page.evaluate(() => window.shaderRetirement.deleted)).toBeGreaterThan(0)
  expect(await page.evaluate(() => window.shaderRetirement.draws)).toBe(draws)
})
