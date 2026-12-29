import { chooseProject } from './controls'
import {test,expect} from '@playwright/test'
for(const theme of ['light','dark'])for(const width of [1440,390])test(`resting matte navigation and project select ${theme} ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'})
 await page.addInitScript(t=>localStorage.setItem('portfolio-theme-choice',t),theme)
 await page.goto('/#about')
 if(width===1440){
  await expect(page.locator('.nav-shell--matte')).toBeVisible()
  await expect(page.locator('.nav-shell--matte canvas')).toHaveCount(0)
  await expect(page.getByRole('radio',{name:'About',exact:true})).toBeChecked()
  await page.getByRole('radio',{name:'Work',exact:true}).click()
 }else{
  await page.locator('.phone-trigger').click()
  await page.getByRole('link',{name:'Work',exact:true}).click()
  await expect(page.locator('#work select')).toBeVisible()
 }
 expect(await chooseProject(page,1)).toBe('Exam Registration System')
 await expect(page.locator('.work-selected h3')).toHaveText('Exam Registration System')
 await page.screenshot({path:`.local/resting-matte-${width}-${theme}.png`})
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 const code=page.locator('.academic .coursework button span:first-child').first()
 if(await code.count())expect(await code.evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(14)
})
