import {test,expect} from '@playwright/test'

test('navigation is immediately operable while the sculpture loads', async ({page})=>{
  await page.route('**/components/FluidSurface.jsx*',route=>route.fulfill({contentType:'application/javascript',body:'export default function FluidSurface(){return null}'}))
  await page.goto('/')
  await expect(page.locator('.site-loader')).toHaveCount(0)
  await page.getByRole('link',{name:'About',exact:true}).click()
  await expect(page).toHaveURL(/#about$/)
})
