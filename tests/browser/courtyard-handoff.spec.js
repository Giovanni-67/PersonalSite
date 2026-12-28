import { test, expect } from '@playwright/test'
const hero = page => page.locator('.courtyard-scroll')
const resting = async page => expect(hero(page)).toHaveAttribute('data-state','resting',{timeout:30000})

// Keep CSS viewport dimensions while reducing software WebGL fill cost.
if (process.env.CI) test.use({ deviceScaleFactor: 0.5 })

test('original entrance autoplays, rests indefinitely, and only later scroll starts encounter', async({page})=>{
 test.setTimeout(120000)
 const errors=[]; page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>localStorage.setItem('portfolio-theme-choice','dark'))
 await page.goto('/')
 await expect(hero(page)).toHaveAttribute('data-state','intro')
 await expect(page.getByRole('button',{name:/skip introduction/i})).toHaveCount(0)
 await resting(page)
 await expect.poll(()=>hero(page).evaluate(el=>Number(getComputedStyle(el).getPropertyValue('--arrival')))).toBeGreaterThan(.99)
 await page.screenshot({path:'.local/cinematic-performance/restored-resting.png'})
 await page.waitForTimeout(3500)
 await expect(hero(page)).toHaveAttribute('data-state','resting')
 await expect(page.locator('video')).toHaveJSProperty('paused',true)
 // Each extra pointer step can block on a software-rendered WebGL frame.
 await page.mouse.move(650,400)
 await page.mouse.down()
 await page.mouse.move(790,435)
 // Software WebGL can block a locator round-trip for over 15 seconds while dragging.
 await expect.poll(()=>page.evaluate(()=>{
   const court=document.querySelector('.courtyard-scroll')
   return court ? Math.abs(parseFloat(getComputedStyle(court).getPropertyValue('--name-x'))) || 0 : 0
 }),{timeout:process.env.CI ? 45000 : 15000}).toBeGreaterThan(0)
 await page.mouse.up()
 await hero(page).evaluate(root => {
   root.addEventListener('cinematic-state', event => {
     if (event.detail.state === 'transition') window.impactTime = root.querySelector('video').currentTime
   })
 })
 await page.mouse.wheel(0,40)
 await expect(hero(page)).toHaveAttribute('data-state','playing',{timeout:15000})
 await expect(page.locator('video')).toHaveAttribute('src',/encounter-dark-desktop/)
 await page.mouse.wheel(0,1000);await page.mouse.wheel(0,-1000)
 await page.waitForFunction(() => window.impactTime !== undefined, null, {timeout:25000})
 const stopped = await page.evaluate(() => window.impactTime)
 expect(stopped).toBeGreaterThan(11.7)
 expect(stopped).toBeLessThan(12.05)
 await expect(page.locator('#top')).toHaveAttribute('data-state','complete')
 await expect(hero(page)).toHaveCount(0)
 await expect(page.getByRole('heading',{name:'About',exact:true})).toBeInViewport()
 await page.waitForTimeout(1300)
 await page.screenshot({path:'.local/cinematic-performance/restored-about.png'})
 await page.mouse.wheel(0,-900)
 await page.keyboard.press('Home')
 await expect.poll(()=>page.locator('#about').evaluate(el=>el.getBoundingClientRect().top)).toBe(0)
 await expect(hero(page)).toHaveCount(0)
 await expect(page.locator('.site-header')).toBeVisible()
 expect(errors).toEqual([])
})

test('light mobile entrance and flash-free handoff, navigation and reduced motion',async({page})=>{
 await page.setViewportSize({width:390,height:640})
 await page.addInitScript(()=>localStorage.setItem('portfolio-theme-choice','light'))
 await page.goto('/');await resting(page)
 await page.screenshot({path:'.local/cinematic-performance/restored-mobile.png'})
 await page.waitForTimeout(400)
 await page.keyboard.press('PageDown')
 await expect(hero(page)).toHaveAttribute('data-state','playing',{timeout:15000})
 await expect(page.locator('video')).toHaveAttribute('src',/encounter-light-portrait/)
 await hero(page).evaluate(root => {
   root.addEventListener('cinematic-state', event => {
     if (event.detail.state !== 'transition') return
     window.handoffFrame = [
       getComputedStyle(root.querySelector('video')).opacity,
       getComputedStyle(root, '::after').content,
       getComputedStyle(document.documentElement, '::after').content,
     ]
   })
 })
 await page.keyboard.press('Escape')
 await expect.poll(() => page.evaluate(() => window.handoffFrame)).toEqual(['1','none','none'])
 await expect(page.getByRole('heading',{name:'About',exact:true})).toBeInViewport()
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/')
 await resting(page)
 // Reduced motion can report resting before Chromium paints the scrollable page.
 await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
 await page.keyboard.press('PageDown')
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(100)
 await expect(hero(page)).not.toHaveAttribute('data-state','playing')
})

test('a direct section link and the brand keep About at the top', async ({ page }) => {
  await page.goto('/#experience')
  await expect(page.locator('#experience-heading')).toBeInViewport()
  await expect(hero(page)).toHaveCount(0)
  await page.getByRole('link', { name: 'Giovanni Peila, back to top' }).click()
  await expect(page.locator('#about-heading')).toBeInViewport()
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
  await expect(hero(page)).toHaveCount(0)
})
