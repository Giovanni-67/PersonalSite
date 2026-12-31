import {test,expect} from '@playwright/test'
import { projects } from '../../src/data/portfolio.js'
import { stackText, projectCTA } from '../../src/components/projects/posterLayout.js'
for(const width of [390,1440]) for(const colorScheme of ['light','dark']){
 test('gallery '+width+colorScheme,async({browser})=>{
 const page=await browser.newPage({viewport:{width,height:900},colorScheme,hasTouch:width===390})
 if(width===1440) await page.addInitScript(()=>{
   const original=CanvasRenderingContext2D.prototype.fillText, ids=new WeakMap()
   window.__posterText=[]
   CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){
     if(this.canvas.height===1200){
       if(!ids.has(this.canvas)){ids.set(this.canvas,window.__posterText.length);window.__posterText.push([])}
       window.__posterText[ids.get(this.canvas)].push({text:String(text),align:this.textAlign,x,y,font:this.font,width:this.measureText(text).width,canvasWidth:this.canvas.width})
     }
     return original.call(this,text,x,y,...rest)
   }
 })
 await page.goto('/#work')
 await page.evaluate(()=>document.fonts.ready)
 const link=page.locator('.work-wall a')
 await expect(link).toHaveAccessibleName('Click to view '+projects[0].title)
 await expect(page.locator('html')).toHaveAttribute('data-theme',colorScheme)
 await expect(page.locator('.work-wall .poster-description')).toContainText('An AI math tutor')
 await expect(page.locator('.work-caption, .work-summary')).toHaveCount(0)
 await expect(page.locator('.work-wall .work-stack')).toHaveText('Qwen 3.8-27B / Groq / MathLive / BigInt')
 await expect(link.locator('svg')).toHaveCount(0)
 if(width===390){
   expect(await page.locator('.work-poster .poster-copy h3').evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Switzer')
 }
 if(width===1440){
   await expect(page.locator('.work-wall')).toHaveAttribute('data-ready','true')
   const painted=await page.evaluate(()=>window.__posterText)
   for(const p of projects){
     const matching=painted.find(rows=>rows.filter(row=>row.align==='center').map(row=>row.text).join(' ')===p.title)
     expect(matching, 'centered poster title: '+p.title).toBeTruthy()
     expect(matching.every(row=>row.font.includes('Switzer')&&row.width<=row.canvasWidth*.69+1&&row.y<1070)).toBe(true)
     const body=matching.filter(row=>row.align==='left').map(row=>row.text).join(' ')
     expect(body).toContain(p.description)
     expect(body).toContain(stackText(p))
   }
   expect(painted.some(rows=>rows.some(row=>row.text==='Click'&&row.align==='right'&&row.font.includes('Switzer')))).toBe(true)
 }

 await expect(link).toBeInViewport()
 if(process.env.REVIEW_DIR){
   await page.waitForTimeout(1800)
   await page.screenshot({path:process.env.REVIEW_DIR+'/after-'+width+colorScheme+'.png'})
 }
 if(width===390) await link.tap()
 else await link.press('Enter')
 await expect(page.locator('dialog')).toBeVisible()
 await page.close()
 })
}
test('menu reveal keeps a tap on the theme action inside the button', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#work')
  const travel = await page.locator('.phone-trigger').evaluate(async trigger => {
    trigger.click()
    await Promise.resolve()
    const button = document.querySelector('.phone-theme')
    const [animation] = button.closest('#phone-links').getAnimations()
    if (!animation) return 0
    animation.pause()
    animation.currentTime = 0
    const start = button.getBoundingClientRect()
    animation.finish()
    const end = button.getBoundingClientRect()
    return Math.abs(end.top - start.top)
  })
  expect(travel).toBeLessThan(20)
})

test('skip, touch navigation, evidence and theme override',async({browser})=>{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,colorScheme:'dark'})
 await page.goto('/')
 await expect(page.locator('.skip-link')).toBeInViewport()
 await page.locator('.skip-link').tap()
 await expect(page.locator('#about-heading')).toBeInViewport()
 await page.locator('.phone-trigger').tap()
 await page.locator('.phone-theme').tap()
 await expect(page.locator('html')).toHaveAttribute('data-theme','light')
 await page.reload()
 await expect(page.locator('html')).toHaveAttribute('data-theme','light')
 await page.locator('.phone-trigger').tap()
 await page.locator('#phone-links a[href="#skills"]').tap()
 await expect(page.locator('#skills-heading')).toBeInViewport()
 await expect(page.locator('#skills').getByRole('button',{name:'List',exact:true})).toHaveAttribute('aria-pressed','true')
 await page.locator('#skills select').selectOption({index:1})
 await page.locator('.skill-list-item[aria-label="Qwen"]').tap()
 await expect(page.locator('.skill-proof p')).toHaveText('A family of AI models supporting text and images. Configured Qwen as Newton’s default Groq model for handwriting review.')
 await expect(page.locator('.skill-proof a')).toHaveAttribute('href','#project/newton')
 await page.locator('.skill-proof a').tap()
 await expect(page.locator('#detail-title')).toContainText('Newton')
 await page.locator('.detail-close').tap()
 await expect(page.locator('#work-title')).toBeInViewport()
 await page.close()
})
test('gallery motion and section navigation have intermediate frames',async({page})=>{
 await page.goto('/#work')
 await page.waitForSelector('.work-wall[data-ready=true]')
 for(const [button,selector] of [[page.getByRole('button',{name:'Next project'}),'.work-wall canvas'],[page.getByRole('radio',{name:'Education'}),null]]){
  await button.click()
  const samples=await page.evaluate(async selector=>{
   const values=[],start=performance.now()
   do{
    await new Promise(requestAnimationFrame)
    if(!selector){values.push([performance.now()-start,scrollY]);continue}
    const canvas=document.querySelector(selector), rect=canvas.getBoundingClientRect(), position=Number(canvas.dataset.position)
    const link=document.querySelector('.work-wall > .poster-action')
    values.push([performance.now()-start,position,rect.toJSON(),link.getBoundingClientRect().toJSON(),link.dataset.project])
   }while(performance.now()-start<1100)
   return values
  },selector)
  const positions=samples.map(s=>s[1])
  expect(new Set(positions).size).toBeGreaterThan(3)
  expect(positions).toEqual([...positions].sort((a,b)=>a-b))
  if(selector){
    // Compute the expected projection in the runner. A production preview has no /src route.
    const variants=['newton','exam','minecraft','slo','rewind','redis']
    for(const [,position,rect,hit,project] of samples){
      const index=((Math.round(position)%6)+6)%6
      const expected=projectCTA({
        width:rect.width,height:rect.height,radius:rect.width*(rect.width<640?.78:.54),
        halfHeight:rect.height*.458,arc:Math.PI*2/6*.968,step:Math.PI*2/6,position,velocity:0,wind:0,windIndex:null
      },index)
      const error=Math.max(Math.abs(hit.left-rect.left-expected.left),Math.abs(hit.top-rect.top-expected.top),Math.abs(hit.width-expected.width),Math.abs(hit.height-expected.height))
      expect(error).toBeLessThan(1)
      expect(project).toBe(variants[index])
    }
  }
  console.log(selector||'navigation',samples.length,'frames',new Set(positions).size,'positions',samples.find(s=>s[1]===positions.at(-1)))
 }
})

for (const [width,height] of [[320,568],[390,640],[1280,650]]) {
 test('short screen scroll action '+width,async({page})=>{
  await page.setViewportSize({width,height})
  await page.goto('/#work')
  await page.evaluate(()=>document.fonts.ready)
  const link=page.locator('.work-wall a')
  await expect(link).toBeInViewport({ratio:1})
  // Desktop replaces the fallback anchor with the projected link on canvas startup.
  if(width===1280){
    await expect(page.locator('.work-wall')).toHaveAttribute('data-ready','true')
    await expect(link).toBeInViewport({ratio:1})
  }
  const box=await link.boundingBox()
  await page.mouse.move(box.x+12,box.y+16)
  await page.mouse.down()
  await page.mouse.move(box.x+50,box.y+16,{steps:5})
  await page.mouse.up()
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(page).toHaveURL(/#work$/)
  await link.click()
  await expect(page.locator('dialog')).toBeVisible()
 })
}
