import {test,expect} from '@playwright/test'

test.use({viewport:{width:390,height:844},hasTouch:true})

test('transparent Skip and menu retain focus, tap area and destination',async({page})=>{
  await page.goto('/')
  const skip=page.getByRole('link',{name:'Skip to About'})
  await expect(skip).toHaveText('Skip')
  await page.keyboard.press('Tab')
  await expect(skip).toBeFocused()
  await skip.press('Enter')
  await expect(page.locator('#about')).toBeFocused()
  const menu=page.getByRole('button',{name:'Navigation menu'})
  for(const control of [skip,menu]){
    await expect(control).toHaveCSS('background-image','none')
    await expect(control).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
    await expect(control).toHaveCSS('border-top-width','0px')
    await expect(control).toHaveCSS('box-shadow','none')
    const box=await control.boundingBox()
    expect(Math.min(box.width,box.height)).toBeGreaterThanOrEqual(44)
  }
  await menu.tap()
  await expect(page.locator('#phone-links')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await expect(menu).toHaveCSS('outline-style','solid')
})

test('experience keeps an accessible position and content-sized spacing for every entry',async({page})=>{
  await page.goto('/#experience')
  const section=page.locator('#experience')
  for(let i=1;i<=4;i++){
    if(i>1)await page.getByRole('button',{name:'Next experience'}).tap()
    const live=section.locator('[aria-live=polite]')
    await expect(live).toContainText(i+' of 4')
    await expect(live).toHaveCSS('width','1px')
    await expect(section).not.toContainText('Swipe or use the arrows')
    const gap=await page.evaluate(()=>document.querySelector('#education-heading').getBoundingClientRect().top-
      document.querySelector('.career__description').getBoundingClientRect().bottom)
    expect(gap).toBeGreaterThan(48)
    expect(gap).toBeLessThan(105)
  }
})
