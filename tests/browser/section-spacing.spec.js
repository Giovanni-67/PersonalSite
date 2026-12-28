import {test, expect} from '@playwright/test'
import {navigate} from './controls'

async function expectEvenSpacing(page) {
  await navigate(page,'Contact')
  await expect(page.locator('#contact-title')).toBeInViewport()
  await expect(page.locator('.contact-surface')).toHaveCSS('transform','none')
  await page.waitForTimeout(1000)
  const gaps=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect()
    return [
      ['.about-resume-link','.work-header'],
      ['.work-wall','.career__header'],
      ['.career__detail','#education-heading'],
      ['.academic__columns','.skill-section__header'],
      ['.skill-groups','#contact-title']
    ].map(([end,start])=>rect(start).top-rect(end).bottom)
  })
  console.log(page.viewportSize().width,gaps)
  expect(Math.max(...gaps)-Math.min(...gaps)).toBeLessThan(1)
  expect(Math.min(...gaps)).toBeGreaterThan(70)
}
for(const width of [390,820,1440]){
  test('equal menu intervals at '+width,async({browser})=>{
    const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390,colorScheme:width===820?'dark':'light'})
    await page.goto('/#experience')
    await page.evaluate(()=>document.fonts.ready)
    await page.getByRole('button',{name:'Next experience'}).click()
    await page.waitForTimeout(800)
    await expectEvenSpacing(page)
    await navigate(page,'Education')
    await page.waitForTimeout(1100)
    await page.locator('#education .coursework button').first().click()
    await page.waitForTimeout(400)
    await expectEvenSpacing(page)
    await navigate(page,'Skills')
    await page.waitForTimeout(1100)
    await page.getByRole('button',{name:'List',exact:true}).click()
    await page.waitForTimeout(1500)
    await expectEvenSpacing(page)
    await page.close()
  })
}
