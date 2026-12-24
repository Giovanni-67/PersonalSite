import { test, expect } from '@playwright/test'

for (const width of [1440, 820, 390]) for (const reducedMotion of ['reduce', 'no-preference'])
test(`rear layers stay selectable after selection ${width} ${reducedMotion}`, async ({ page }) => {
  await page.setViewportSize({width, height: 900})
  await page.emulateMedia({ reducedMotion })
  await page.goto('/#project/newton')
  if (width === 390) {
    await expect(page.locator('.architecture-stage')).toHaveAttribute('data-view', 'read')
    await expect(page.getByRole('slider', { name: 'Layer separation' })).toHaveCount(0)
    for (const index of [2, 1, 0, 1, 2, 0]) {
      const plate = page.locator('.architecture-plate').nth(index)
      await plate.click()
      await expect(plate).toHaveAttribute('aria-pressed', 'true')
      await expect(plate).toHaveCSS('transform', 'none')
      await expect(page.locator('.layer-list li').nth(index)).toHaveAttribute('data-focused', 'true')
    }
    return
  }
  await expect(page.getByRole('button', { name: '3D View', exact: true })).toHaveAttribute('aria-pressed', 'true')
  const plates = page.locator('.architecture-plate')
  for (const plate of await plates.all()) {
    const facing = await plate.evaluate(element => {
      const m = new DOMMatrix(getComputedStyle(element).transform)
      return [m.m12, m.m13, m.m21, m.m23, m.m31, m.m32]
    })
    expect(facing).toEqual([0, 0, 0, 0, 0, 0])
  }
  for (const index of [2, 1, 0, 1, 2, 0]) {
    const plate = plates.nth(index)
    await plate.scrollIntoViewIfNeeded()
    // Find an actually exposed part of the card, without forced clicks or reset.
    let point
    await expect.poll(async () => {
      point = await plate.evaluate(element => {
        const r = element.getBoundingClientRect()
        for (let y = r.top + 8; y < r.bottom - 8; y += 12)
          for (let x = r.left + 8; x < r.right - 8; x += 12)
            if (element.contains(document.elementFromPoint(x, y))) return {x, y}
        return null
      })
      return Boolean(point)
    }).toBe(true)
    await page.mouse.click(point.x, point.y)
    await expect(plate).toHaveAttribute('aria-pressed', 'true')
    await expect.poll(() => plate.evaluate(element => {
      const m = new DOMMatrix(getComputedStyle(element).transform)
      return Math.abs(m.m43 - 38)
    })).toBeLessThan(.1)
  }
  await page.getByRole('button', { name: 'Reset View', exact: true }).click()
  await expect(page.locator('.architecture-plate[data-focused="true"]')).toHaveCount(0)
  await page.getByRole('slider', { name: 'Layer separation' }).fill('50')
  await expect(page.getByRole('slider', { name: 'Layer separation' })).toHaveValue('50')
})
