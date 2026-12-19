import {test,expect} from '@playwright/test'

test('mobile uses plain theme controls, readable headings and reliable native swipes',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const page=await context.newPage()
 await page.goto('/#experience')
 const row=page.getByRole('tablist',{name:'Experience timeline'}), tabs=row.getByRole('tab')
 await expect(page.locator('.theme-switch')).toHaveText(/^(Light|Dark)$/)
 await expect(page.locator('.theme-swatch')).toHaveCount(0)
 const initial=await page.locator('html').getAttribute('data-theme')
 await page.locator('.theme-switch').click()
 await expect(page.locator('html')).not.toHaveAttribute('data-theme',initial)
 const client=await context.newCDPSession(page)
 for(let index=1;index<5;index++){
  await row.scrollIntoViewIfNeeded()
  const b=await row.boundingBox(), y=b.y+b.height/2
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width*.85,y}]})
  for(let n=1;n<=12;n++){
   await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:b.x+b.width*(.85-.70*n/12),y}]})
   await page.waitForTimeout(20)
  }
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await expect(tabs.nth(index)).toHaveAttribute('aria-selected','true')
  await expect.poll(()=>row.evaluate((el,i)=>Math.abs(el.scrollLeft-el.children[i].offsetLeft),index)).toBeLessThan(2)
 }
 await expect(page.locator('.career__detail>div')).toBeHidden()
 expect(await page.locator('.career__detail').evaluate(el=>el.offsetHeight)).toBeLessThan(150)
 await page.screenshot({path:'.local/mobile-experience-fixed.png'})
 await page.locator('#work').scrollIntoViewIfNeeded()
 expect(await page.locator('#work-title').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(32)
 await expect(page.locator('.work-link-arrow')).toBeVisible()
 await expect(page.locator('.work-link-text-arrow')).toBeHidden()
 await page.screenshot({path:'.local/mobile-work-fixed.png'})
 await page.locator('#contact-title').scrollIntoViewIfNeeded()
 expect(await page.locator('#contact-title').evaluate(el=>getComputedStyle(el).filter)).toBe('none')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 await context.close()
})

test('mobile loader covers video readiness until courtyard textures are ready',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const page=await context.newPage()
 let release, intercepted = false
 const hold=new Promise(resolve=>release=resolve)
 await page.route('**/courtyard-sky.hdr',async route=>{intercepted=true;await hold;await route.continue()})
 await page.goto('/')
 const hero=page.locator('.cinematic-video'),loader=page.locator('.courtyard-loading')
 await expect.poll(()=>intercepted,{timeout:30000}).toBe(true)
 await expect(hero).not.toHaveAttribute('data-scene-ready','true')
 await expect(loader).toBeVisible()
 await expect(hero).not.toHaveAttribute('data-court-ready')
 release()
 await expect(hero).toHaveAttribute('data-scene-ready','true',{timeout:30000})
 await expect(hero).toHaveAttribute('data-court-ready','true',{timeout:30000})
 await expect(loader).toBeHidden()
 await expect(hero).toHaveAttribute('data-state','resting',{timeout:30000})
 await page.screenshot({path:'.local/mobile-name-fixed.png'})
 await context.close()
})
