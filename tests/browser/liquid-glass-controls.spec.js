import {test,expect} from '@playwright/test'

for(const width of [1440,1024,390,320])for(const theme of ['light','dark'])test(`documented glass navigation at ${width}px in ${theme}`,async({page})=>{
 await page.setViewportSize({width,height:900})
 await page.addInitScript(t=>localStorage.setItem('portfolio-theme-choice',t),theme)
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/#about')
 const shell=page.locator('.nav-shell--glass'),nav=page.getByRole('navigation',{name:'Primary navigation'})
 if(width<=720){
  const trigger=nav.getByRole('button',{name:'Navigation menu'})
  await trigger.press('Enter')
  await expect(nav.locator('#phone-links a')).toHaveCount(6)
  await expect(nav.locator('.phone-theme')).toHaveText(theme==='dark'?'Switch to light mode':'Switch to dark mode')
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await trigger.click()
  await nav.getByRole('link',{name:'Work',exact:true}).click()
  await expect(page).toHaveURL(/#work$/)
  await expect(trigger).toHaveAttribute('aria-expanded','false')
  await trigger.click()
  await nav.locator('.phone-theme').click()
  await trigger.click()
 }else{
 await expect(shell).toHaveAttribute('data-glass-ready','')
 await expect(shell).toHaveAttribute('data-glass-tone',theme)
 await expect(page.locator('.theme-swatch')).toHaveCount(0)
 await expect(page.locator('.theme-switch')).toHaveText(theme==='dark'?'Light':'Dark')
 // Hover/scroll and repeated drawing must not make a light card become dark.
 const tones=await shell.evaluate(async el=>{const result=[];for(let i=0;i<16;i++){result.push(el.dataset.glassTone);await new Promise(r=>setTimeout(r,40))}return result})
 expect(new Set(tones)).toEqual(new Set([theme]))
 if(width>=1200){
  const group=nav.getByRole('radiogroup',{name:'Page sections'})
  await expect(group.locator('[data-glass-highlight]')).toHaveCount(1)
  await expect(nav.locator('[data-slot="button"]')).toHaveCount(0)
  const from=await group.getByRole('radio',{name:'About',exact:true}).boundingBox(),to=await group.getByRole('radio',{name:'Work',exact:true}).boundingBox()
  await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down()
  await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:12})
  await expect(group).toHaveAttribute('data-glass-moving','')
  await page.mouse.up()
  await expect(page).toHaveURL(/#work$/)
 }else{
  const menu=nav.getByRole('combobox',{name:'Navigate to section'})
  await menu.click();await expect(page.getByRole('listbox')).toBeVisible()
  await expect(page.getByRole('listbox').getByRole('option')).toHaveCount(6)
  await expect(page.getByRole('listbox').getByRole('option').last()).toHaveCSS('opacity','1')
  await page.screenshot({path:`.local/glass-select-${width}-${theme}.png`})
  await page.getByRole('listbox').getByRole('option',{name:'Work',exact:true}).click()
  await expect(page).toHaveURL(/#work$/)
  await expect(menu).toHaveAttribute('aria-expanded','false')
 }
 await page.locator('.theme-switch').click()
 }
 const opposite=theme==='dark'?'light':'dark'
 if(width>720) await expect(shell).toHaveAttribute('data-glass-tone',opposite)
 await expect(page.locator('html')).toHaveAttribute('data-theme',opposite)
 const next=page.getByRole('button',{name:'Next project'})
 await next.scrollIntoViewIfNeeded();await next.hover()
 const icon=next.locator('svg')
 await expect(icon).toBeVisible()
 expect(await icon.evaluate(el=>({color:getComputedStyle(el).color,opacity:getComputedStyle(el).opacity}))).toEqual({color:opposite==='dark'?'rgb(234, 232, 227)':'rgb(36, 43, 44)',opacity:'1'})
 await page.screenshot({path:`.local/glass-corrected-tested-${width}-${theme}.png`})
 await next.click();await expect(page.locator('.work-selected h3')).toHaveText('Exam Registration System')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 expect(errors).toEqual([])
})

test('native glass tabs work with keyboard and without the WebGL engine',async({page})=>{
 await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,options){if(type==='webgl2'&&options?.premultipliedAlpha===true&&options?.antialias===false)return null;return get.call(this,type,options)}})
 await page.goto('/#about')
 const group=page.getByRole('radiogroup',{name:'Page sections'})
 await group.getByRole('radio',{name:'About',exact:true}).focus()
 await page.keyboard.press('ArrowRight')
 await expect(page).toHaveURL(/#work$/)
 await expect(group.getByRole('radio',{name:'Work',exact:true})).toBeFocused()
 await expect(page.locator('.nav-shell--glass')).not.toHaveAttribute('data-glass-ready')
})

test('glass receives the finished light backdrop instead of a cleared black frame',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.addInitScript(()=>localStorage.setItem('portfolio-theme-choice','light'))
 await page.goto('/#work')
 const button=page.getByRole('button',{name:'Next project'})
 await button.scrollIntoViewIfNeeded();await button.hover()
 await expect(button).toHaveAttribute('data-glass-ready','')
 await expect.poll(()=>button.evaluate(el=>{
  const canvas=el.querySelector('canvas'),rect=canvas.getBoundingClientRect(),host=el.getBoundingClientRect()
  const x=Math.floor((host.x+host.width/2-rect.x)*canvas.width/rect.width)
  const y=Math.floor((host.y+host.height/2-rect.y)*canvas.height/rect.height)
  const pixel=canvas.getContext('2d').getImageData(x,y,1,1).data
  return (pixel[0]+pixel[1]+pixel[2])/3
 })).toBeGreaterThan(150)
})
