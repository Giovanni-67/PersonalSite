import {test,expect} from '@playwright/test'

for(const width of [1440,390])for(const theme of ['dark','light'])test(`Liquid Glass navigation works at ${width}px in ${theme}`,async({page})=>{
 await page.setViewportSize({width,height:900})
 await page.addInitScript(t=>localStorage.setItem('portfolio-theme-choice',t),theme)
 const errors=[];page.on('pageerror',error=>errors.push(error.message))
 await page.goto('/#about')
 const shell=page.locator('.nav-shell--glass')
 await expect(shell).toHaveAttribute('data-glass-ready','')
 await expect(shell).toHaveAttribute('data-glass-tone',theme)
 if(width<900){
  await expect(page.locator('.theme-mobile-label')).toBeVisible()
  await expect(page.locator('.theme-swatch')).toBeHidden()
  await page.getByRole('button',{name:'Open navigation'}).click()
 }
 const work=page.getByRole('navigation',{name:'Primary navigation'}).getByRole('link',{name:'Work',exact:true})
 await work.focus();await page.keyboard.press('Enter')
 await expect(page).toHaveURL(/#work$/)
 if(width<900)await expect(page.getByRole('button',{name:'Open navigation'})).toHaveAttribute('aria-expanded','false')
 await page.getByRole('button',{name:`Change theme to ${theme==='dark'?'light':'dark'}`}).click()
 await expect(page.locator('html')).toHaveAttribute('data-theme',theme==='dark'?'light':'dark')
 await expect(shell).toHaveAttribute('data-glass-tone',theme==='dark'?'light':'dark')
 await page.getByRole('button',{name:'Next project'}).scrollIntoViewIfNeeded()
 await expect(page.getByRole('button',{name:'Next project'})).toHaveAttribute('data-glass-ready','')
 await page.getByRole('button',{name:'Next project'}).click()
 await expect(page.locator('.work-selected h3')).toHaveText('Exam Registration System')
 await page.screenshot({path:`.local/glass-tested-${width}-${theme}.png`})
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
 expect(errors).toEqual([])
})

test('glass controls retain native links and buttons without the WebGL glass engine',async({page})=>{
 await page.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,options){
   if(type==='webgl2'&&options?.premultipliedAlpha===true&&options?.antialias===false)return null
   return get.call(this,type,options)
  }
 })
 await page.goto('/#about')
 const theme=page.getByRole('button',{name:/Change theme/})
 await expect(theme).toBeVisible()
 await theme.click()
 const work=page.getByRole('navigation',{name:'Primary navigation'}).getByRole('link',{name:'Work',exact:true})
 await work.click()
 await expect(page).toHaveURL(/#work$/)
 await page.getByRole('button',{name:'Next project'}).click()
 await expect(page.locator('.work-selected h3')).toHaveText('Exam Registration System')
 await expect(page.locator('.nav-shell--glass')).not.toHaveAttribute('data-glass-ready')
})
