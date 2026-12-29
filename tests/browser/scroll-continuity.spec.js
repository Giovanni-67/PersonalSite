import { test, expect } from '@playwright/test'

for (const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:670}]) {
  for (const theme of ['light','dark']) {
    test('About and Work share an overlapping painted seam at '+viewport.width+' '+theme, async ({page}) => {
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
          workshop:workshop.backgroundImage,
          workshopSize:workshop.backgroundSize,
          overlap:Number.parseFloat(workshop.top),
          mask:workshop.maskImage,
          filter:workshop.filter,
          pointer:workshop.pointerEvents,
          horizontal:section.overflowX,
          vertical:section.overflowY,
          overflow:document.documentElement.scrollWidth-innerWidth,
        }
      })
      expect(Math.abs(scene.gap)).toBeLessThan(1)
      expect(scene.mountain).toContain('ink-'+theme+'.webp')
      expect(scene.mountainSize).toBe('cover')
      expect(scene.workshop).toContain('workshop.webp')
      expect(['cover','auto 100%']).toContain(scene.workshopSize)
      expect(scene.overlap).toBeLessThanOrEqual(-65)
      expect(scene.mask).toContain('linear-gradient')
      expect(scene.filter).toContain('grayscale')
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
