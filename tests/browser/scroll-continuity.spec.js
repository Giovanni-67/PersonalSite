import { test, expect } from '@playwright/test'

for (const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:670}]) {
  for (const theme of ['light','dark']) {
    test('About and Work use separate feathered panels at '+viewport.width+' '+theme, async ({page}) => {
      await page.setViewportSize(viewport)
      await page.emulateMedia({colorScheme:theme})
      await page.goto('/#about')
      const about=page.locator('#about')
      const work=page.locator('#work')
      await work.scrollIntoViewIfNeeded()
      await expect(work).toHaveAttribute('data-art-ready','')
      const scene=await page.evaluate(()=>{
        const a=document.querySelector('#about')
        const w=document.querySelector('#work')
        const mountain=getComputedStyle(a.querySelector('.painting.ink'))
        const workshop=getComputedStyle(w,'::before')
        const section=getComputedStyle(w)
        return {
          gap:w.getBoundingClientRect().top-a.getBoundingClientRect().bottom,
          mountain:mountain.backgroundImage,
          mountainSize:mountain.backgroundSize,
          mountainFilter:mountain.filter,
          workshop:workshop.backgroundImage,
          workshopSize:workshop.backgroundSize,
          workshopPosition:workshop.backgroundPosition,
          workshopTop:Number.parseFloat(workshop.top),
          mountainEdge:a.querySelector('.painting.ink').getBoundingClientRect().bottom-a.getBoundingClientRect().bottom,
          mountainMask:mountain.maskImage,
          aboutPaper:getComputedStyle(a.querySelector(".about-aperture")).backgroundImage,
          workPaper:section.backgroundImage,
          mask:workshop.maskImage,
          filter:workshop.filter,
          workshopOpacity:workshop.opacity,
          paperMatrix:document.querySelector('#workshop-paper-'+document.documentElement.dataset.theme+' feColorMatrix')?.getAttribute('values'),
          pointer:workshop.pointerEvents,
          horizontal:section.overflowX,
          vertical:section.overflowY,
          overflow:document.documentElement.scrollWidth-innerWidth,
        }
      })
      expect(Math.abs(scene.gap)).toBeLessThan(1)
      expect(scene.mountain).toContain('ink-'+theme+'.webp')
      expect(scene.mountainSize).toBe('cover')
      if(viewport.width<=720) expect(scene.mountainFilter).toContain('saturate(1.35)')
      else if(theme==='light') expect(scene.mountainFilter).toContain('saturate(1.08)')
      expect(scene.workshop).toContain('workshop.webp')
      expect(scene.workshopSize).toBe('auto 116%')
      expect(scene.workshopPosition.endsWith('100%')).toBe(true)
      expect(scene.workshopTop).toBe(0)
      expect(scene.mountainEdge).toBeLessThanOrEqual(1)
      expect(scene.mountainMask).toContain('linear-gradient')
      expect(scene.mountainMask).toContain('rgba(0, 0, 0, 0)')
      expect(scene.mountainMask).toContain('data:image/svg+xml')
      expect(scene.mask).toContain('data:image/svg+xml')
      expect(scene.aboutPaper).toContain('radial-gradient')
      expect(scene.workPaper).toContain('radial-gradient')
      expect(scene.mask).toContain('linear-gradient')
      expect(scene.filter).toContain('workshop-paper-'+theme)
      expect(scene.paperMatrix).toBeTruthy()
      expect(scene.filter).toContain('grayscale(0.05)')
      expect(scene.workshopOpacity).toBe(theme==='dark' ? (viewport.width>900 ? '0.46':'0.32') : (viewport.width>900 ? '0.55':'0.3'))
      expect(scene.pointer).toBe('none')
      expect(scene.horizontal).toBe('clip')
      expect(scene.vertical).toBe('visible')
      expect(scene.overflow).toBe(0)
      const resume=about.locator('.about-resume-link')
      await resume.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
      await expect(resume).toBeVisible()
      await expect.poll(()=>resume.evaluate(el=>{
        const r=el.getBoundingClientRect()
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('a')===el
      })).toBe(true)
      await expect(work.getByRole('button',{name:'Next project'})).toBeEnabled()
    })
  }
}
