import {test,expect} from '@playwright/test'

test('navigation is immediately operable while the courtyard assets load', async ({page})=>{
  await page.route('**/assets/environments/*.glb', route => route.abort())
  await page.goto('/')
  await expect(page.locator('.site-loader')).toHaveCount(0)
  await page.getByRole('link',{name:'About',exact:true}).click()
  await expect(page).toHaveURL(/#about$/)
})
