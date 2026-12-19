import {test,expect} from '@playwright/test'

test('navigation is immediately operable while the courtyard assets load', async ({page})=>{
  await page.route('**/assets/environments/*.glb', route => route.abort())
  await page.goto('/')
  await expect(page.locator('.courtyard-loading')).toBeVisible()
  await page.getByRole('link', {name:'Skip to selected work'}).press('Enter')
  await expect(page).toHaveURL(/#work$/)
  await expect(page.locator('#work')).toBeFocused()
  await expect(page.locator('.courtyard-loading')).toHaveCount(0)
})
