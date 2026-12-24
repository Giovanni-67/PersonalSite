import { chooseProject, navigate } from './controls'
import { test, expect } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

test('Chrome themes persist and every project opens from the cylinder', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('portfolio-theme-choice')) localStorage.setItem('portfolio-theme-choice','jade')
  })
  await page.goto('/#about')
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  await page.getByRole('button',{name:'Change theme to dark'}).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  for (let index = 0; index < 6; index++) {
    const title = await chooseProject(page, index)
    await expect(page.locator('.work-selected h3')).toHaveText(title)
    await page.getByRole('link',{name:'Click To See More'}).click()
    await expect(page.getByRole('dialog').getByRole('heading',{name:title,exact:true})).toBeVisible()
    await page.locator('.study-action').click()
    await expect(page.locator('.example-flow li[data-reached=true]')).toHaveCount(3)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})

test('mobile navigation reaches the accessible skills list',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#about')
  await navigate(page, 'Skills')
  await page.getByRole('button',{name:'List',exact:true}).click()
  await expect(page.getByRole('button',{name:'List',exact:true})).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
})
