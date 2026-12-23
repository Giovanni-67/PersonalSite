import { test, expect } from '@playwright/test'

// Keep CSS viewport dimensions while reducing software WebGL fill cost.
if (process.env.CI) test.use({ deviceScaleFactor: 0.5 })

test('the accessible ASCII name remains visible when reduced motion skips the entrance', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const name = page.getByRole('heading', { name: 'Giovanni Peila', exact: true })
  await expect(name).toHaveCSS('opacity', '1')
  const painted = () => name.locator('canvas').evaluate(canvas => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
    return pixels.some((value, index) => index % 4 === 3 && value > 0)
  })
  await expect.poll(painted).toBe(true)
})
