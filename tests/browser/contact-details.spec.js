import {test,expect} from '@playwright/test'

for(const width of [1440,390])for(const theme of ['light','dark'])test(`compact equal contact links at ${width}px in ${theme}`,async({page})=>{
 await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:'reduce'})
 await page.addInitScript(t=>localStorage.setItem('portfolio-theme-choice',t),theme)
 await page.goto('/#contact')
 const links=page.locator('.contact-options a')
 await expect(links).toHaveText(['LinkedIn','GitHub'])
 const styles=await links.evaluateAll(es=>es.map(e=>({font:getComputedStyle(e).fontSize,weight:getComputedStyle(e).fontWeight,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height})))
 expect(styles.every(s=>s.font===styles[0].font&&s.weight===styles[0].weight&&Math.abs(s.width-styles[0].width)<1&&s.height===styles[0].height)).toBe(true)
 await expect(page.getByRole('link',{name:'giovannipeila67@gmail.com',exact:true})).toHaveAttribute('href','mailto:giovannipeila67@gmail.com')
 await expect(page.locator('.contact-email-tools')).toHaveCount(0)
 expect(await page.locator('#contact-title').evaluate(el=>getComputedStyle(el).filter)).toBe('none')
 if(width===390){
  await expect(links.locator('canvas')).toHaveCount(0)
  for(const link of await links.all()){
   await expect(link).toBeVisible()
   await expect(link).toHaveAttribute('href',/^https:/)
   expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44)
  }
 }else{
  await expect(links.first()).toHaveAttribute('data-glass-ready','')
  // Check the painted glass, not just its DOM colour: a cleared WebGL backdrop was black.
  await expect.poll(()=>links.first().evaluate(el=>{
   const c=el.querySelector('canvas'),r=c.getBoundingClientRect(),b=el.getBoundingClientRect()
   const x=Math.floor((b.x+b.width/2-r.x)*c.width/r.width),y=Math.floor((b.y+b.height/2-r.y)*c.height/r.height)
   const pixel=c.getContext('2d').getImageData(x,y,1,1).data
   return (pixel[0]+pixel[1]+pixel[2])/3
  })).toBeGreaterThan(theme==='light'?150:0)
 }
 await page.screenshot({path:`.local/contact-compact-${width}-${theme}.png`})
 await expect(page.locator('#contact')).not.toContainText('I’m always interested')
 await expect(page.locator('#about')).toContainText('system design')
 const resume=page.locator('#about').getByRole('link',{name:'Resume',exact:true})
 await expect(resume).toBeVisible()
 await expect(page.locator('#about .about-languages')).toBeVisible()
 expect(await resume.evaluate(link=>link.getBoundingClientRect().top >= document.querySelector('.about-languages').getBoundingClientRect().bottom)).toBe(true)
 await expect(resume).toHaveAttribute('href','/assets/Giovanni_Peila_Resume.pdf')
 await expect(resume).toHaveAttribute('download','')
 expect(await resume.evaluate(el=>getComputedStyle(el).textDecorationLine)).toContain('underline')
 await expect(page.locator('#about')).not.toContainText('privacy')
 await expect(page.locator('#about')).not.toContainText('trading')
 await expect(page.locator('#about')).toContainText('Outside of programming, I enjoy going to the gym, playing sports and video games, investing, collecting cards, and reading historical nonfiction.')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
})
