import { test, expect } from '@playwright/test'

test('3D layers face forward and exposed rear cards remain selectable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#project/newton')
  await page.getByRole('button', { name: '3D view', exact: true }).click()
  const plates = page.locator('.architecture-plate')
  for (const plate of await plates.all()) {
    const facing = await plate.evaluate(element => {
      const m = new DOMMatrix(getComputedStyle(element).transform)
      return [m.m12, m.m13, m.m21, m.m23, m.m31, m.m32]
    })
    expect(facing).toEqual([0, 0, 0, 0, 0, 0])
  }
  for (const index of [2, 1, 0]) {
    await page.getByRole('button', { name: 'Reset view', exact: true }).click()
    const plate = plates.nth(index)
    await plate.scrollIntoViewIfNeeded()
    const box = await plate.boundingBox()
    // The lower left edge remains exposed behind the cards in front.
    await page.mouse.click(box.x + 12, box.y + box.height - 12)
    await expect(plate).toHaveAttribute('aria-pressed', 'true')
  }
  await page.getByRole('button', { name: 'Reset view', exact: true }).click()
  await expect(page.locator('.architecture-plate[data-focused="true"]')).toHaveCount(0)
  await page.getByRole('slider', { name: 'Layer separation' }).fill('50')
  await expect(page.getByRole('slider', { name: 'Layer separation' })).toHaveValue('50')
})
