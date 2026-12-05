import { test, expect } from '@playwright/test'

test('each project selection loads its matching photograph', async ({ page }) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/#work')
  const chooser = page.getByLabel('Select a project')
  const filenames = ['newton','exam-registration','minecraft','cal-poly-slo','rewind','redis']
  await expect(chooser.locator('option')).toHaveCount(filenames.length)
  for (const [index,name] of filenames.entries()) {
    await chooser.selectOption(String(index))
    const image = page.locator('.work-poster')
    await expect(image).toHaveAttribute('src', '/assets/projects/gallery/' + name + '.webp')
    await image.evaluate(image => image.decode())
    expect(await image.evaluate(image => image.naturalWidth)).toBeGreaterThan(0)
    await expect(image).toHaveAttribute('alt', /.+/)
  }
})
