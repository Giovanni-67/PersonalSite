import { test, expect } from '@playwright/test'

test('handwriting keeps the reference proportions and settles to the original ink', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/')
  const mark=page.locator('#top .signature')
  await expect(mark).toHaveAttribute('data-writing','true')
  await expect(mark).not.toHaveAttribute('data-writing','true')
  const box=await mark.boundingBox()
  expect(box.width/box.height).toBeCloseTo(559/342,2)
  const mask=await mark.locator('.signature-ink').evaluate(el=>getComputedStyle(el).maskImage)
  expect(mask).toContain('/signature/ink.png')
  await page.getByRole('button',{name:'Change theme to chrome'}).click()
  await expect(mark.locator('.signature-ink')).toHaveCSS('mask-image',mask)
  await expect(mark).not.toHaveAttribute('data-writing','true')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await expect(mark.locator('.signature-ink')).toBeVisible()
  await expect(mark.locator('canvas')).toBeHidden()
})

