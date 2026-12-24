import {test,expect} from '@playwright/test'

// Keep CSS viewport dimensions while reducing software WebGL fill cost.
if (process.env.CI) test.use({ deviceScaleFactor: 0.5 })

test('live opening has no poster perspective swap',async({page})=>{
 await page.setViewportSize({width:2400,height:1200})
 await page.route('**/courtyard-sky.hdr',async route=>{await new Promise(resolve=>setTimeout(resolve,1800));await route.continue()})
 // Record the first camera publication before slow frames can advance the entrance.
 await page.addInitScript(() => {
   const observer = new MutationObserver(records => {
     const first = records.find(r => r.attributeName === 'data-camera' && r.target.id === 'top')
     if (!first) return
     window.firstCamera = JSON.parse(first.target.dataset.camera)
     observer.disconnect()
   })
   observer.observe(document, { subtree:true, attributes:true, attributeFilter:['data-camera'] })
 })
 await page.goto('/')
 await expect(page.locator('.cinematic-video .courtyard-poster')).toHaveCount(0)
 const canvas=page.locator('.cinematic-video .terrain-view')
 await expect(canvas).toHaveCSS('opacity','1')
 await expect(page.locator('#top')).toHaveAttribute('data-camera',/.+/)
 const first=await page.evaluate(() => window.firstCamera)
 expect(first.position).toEqual([0,1.64,10.65])
 expect(first.fov).toBe(70)
 await expect(page.locator('#top')).toHaveAttribute('data-state','resting',{timeout:30000})
 await page.screenshot({path:'.local/camera-continuity/resting-final.png'})
})

test('camera remains fixed from wind-up through strike in both framings',async({page})=>{
 for(const viewport of [{width:1280,height:768},{width:720,height:1280}]){
  await page.setViewportSize(viewport)
  await page.goto('/?hero=webgl')
  await page.waitForFunction(()=>document.querySelector('#top')?.dataset.captureReady==='true',null,{timeout:30000})
  const cameras=[]
  // The extended walk shifts the fixed-camera portion two seconds later.
  for(const seconds of [16,17,18,18.3333333333]){
   await page.evaluate(seconds=>document.querySelector('#top').dispatchEvent(new CustomEvent('cinematic-capture',{detail:{seconds}})),seconds)
   await page.waitForFunction(seconds=>document.querySelector('#top').dataset.captured===seconds.toFixed(6),seconds)
   cameras.push(JSON.parse(await page.locator('#top').getAttribute('data-camera')))
  }
  expect(cameras.slice(1)).toEqual([cameras[0],cameras[0],cameras[0]])
 }
})
