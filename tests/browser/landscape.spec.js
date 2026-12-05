import { test, expect } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

test('Chrome themes persist and every project opens from the cylinder', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('portfolio-theme-choice')) localStorage.setItem('portfolio-theme-choice','jade')
  })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  await page.getByRole('button',{name:'Change theme to light'}).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme','light')
  const chooser=page.getByRole('combobox',{name:'Select a project'})
  const titles=await chooser.locator('option').allTextContents()
  expect(titles).toHaveLength(6)
  for(const title of titles){
    await chooser.selectOption({label:title})
    await expect(page.locator('.work-selected h3')).toHaveText(title)
    await page.getByRole('link',{name:'Explore project'}).click()
    await expect(page.getByRole('dialog').getByRole('heading',{name:title,exact:true})).toBeVisible()
    await page.locator('.study-action').click()
    await expect(page.locator('.example-flow li[data-reached=true]')).toHaveCount(3)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})

test('mobile navigation reaches the accessible skills list',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/')
  await page.getByRole('button',{name:'Open navigation'}).click()
  await page.getByRole('navigation').getByRole('link',{name:'Skills'}).click()
  await page.getByRole('button',{name:'List',exact:true}).click()
  await expect(page.getByRole('button',{name:'List',exact:true})).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390)
})
