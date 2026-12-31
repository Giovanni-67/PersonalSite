import { test, expect } from '@playwright/test'

test('each section keeps its own painting across themes', async ({ page }) => {
  await page.goto('/#work')
  await expect(page.locator('#skills .ink-grove .ink-butterfly')).toHaveCount(2)
  await expect(page.locator('#education .ink-grove')).toHaveCount(0)
  await expect(page.locator('#skills .ink-grove')).toHaveAttribute('aria-hidden','true')
  await expect(page.locator('#skills .ink-grove')).toHaveCSS('pointer-events','none')
  const art = [
    ['#about .painting.ink', null, 'ink-'],
    ['#work', '::before', 'workshop.'],
    ['#experience .river', '::before', 'panorama-'],
    ['#education', '::before', 'scholar-treasures.'],
    ['#skills', '::before', 'academy.'],
  ]
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('.theme-switch').click()
    for (const [selector, pseudo, file] of art) {
      const painting = page.locator(selector)
      await painting.scrollIntoViewIfNeeded()
      await expect.poll(() => painting.evaluate((el, part) =>
        getComputedStyle(el, part).backgroundImage, pseudo)).toContain('/assets/ink/' + file)
    }
  }
})

test('About keeps the mountain print intact under the pointer in both themes', async ({page}) => {
  await page.goto('/#about')
  const art = page.locator('#about .painting.ink')
  await art.scrollIntoViewIfNeeded()
  for (const theme of ['light', 'dark']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('.theme-switch').click()
    await expect(art).toHaveCSS('background-image', new RegExp('ink-' + theme + '.webp'))
    const box = await art.boundingBox()
    await page.mouse.move(box.x + box.width * .75, box.y + box.height * .45)
    await page.mouse.move(box.x + box.width * .8, box.y + box.height * .55, {steps: 8})
    await expect(page.locator('#about canvas.painting')).toHaveCount(0)
    await expect(art).toHaveCSS('background-image', new RegExp('ink-' + theme + '.webp'))
  }
})

test('the three monks shift in place without changing their initial pose', async ({page}) => {
  await page.goto('/#about')
  const seek = (scene, time) => scene.evaluate((el, ms) => {
    for (const animation of el.getAnimations({subtree:true})) {
      animation.pause()
      animation.currentTime = ms
    }
  }, time)
  const monks = page.locator('#about .ink-trail')
  const poses = (group = '.waiting') => monks.locator(group + ' .monk-sprite').evaluateAll(
    nodes => nodes.map(node => getComputedStyle(node).transform)
  )
  await seek(monks, 20000)
  await expect(monks.locator('.pair')).toHaveCSS('opacity', '1')
  const stride = await poses('.pair')
  expect(stride).toHaveLength(2)
  await seek(monks, 20660)
  expect(await poses('.pair')).not.toEqual(stride)
  await seek(monks, 21320)
  expect(await poses('.pair')).toEqual(stride)
  // Sample inside a frame, away from the exact step boundary of the staggered blue monk.
  await seek(monks, 35050)
  await expect(monks.locator('.waiting')).toHaveCSS('opacity', '1')
  const before = await poses()
  expect(before).toHaveLength(3)
  await seek(monks, 36400)
  expect((await poses()).map((p, i) => p !== before[i])).toEqual([true,true,true])
  await seek(monks, 38650)
  expect(await poses()).toEqual(before)
})

test('a dragged lantern swings independently of its label without selecting it', async ({ page }) => {
  await page.goto('/#skills')
  await page.locator('#skills').getByRole('button',{name:'Lanterns',exact:true}).click()
  const button = page.locator('.skill-lantern[aria-label="Python"]')
  await button.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await page.evaluate(() => document.fonts.ready)
  const center = async (locator) => {
    const box = await locator.boundingBox()
    return box.x + box.width / 2
  }
  const lamp = button.locator('canvas')
  const label = button.locator('.skill-lantern-label')
  const start = await center(label)
  const { y, height } = await lamp.boundingBox()
  await page.mouse.move(start, y + height / 2)
  await page.mouse.down()
  await page.mouse.move(start + 90, y + height / 2, { steps: 5 })
  await expect.poll(() => center(lamp)).toBeGreaterThan(start + 18)
  expect(await center(label)).toBeCloseTo(start, 0)
  await page.mouse.up()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => center(lamp)).toBeLessThan(start + 12)
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
})

for (const theme of ['light', 'dark']) {
  test(`ripples reach both sides of the reflection without painting the bank in ${theme}`, async ({
    page,
  }) => {
    await page.addInitScript((t) => localStorage.setItem('portfolio-theme-choice', t), theme)
    await page.goto('/#contact')
    const lake = page.locator('canvas.lake')
    const read = () =>
      lake.evaluate((el) => {
        const sum = (x, y, w, h) =>
          el
            .getContext('2d')
            .getImageData(el.width * x, el.height * y, el.width * w, el.height * h)
            .data.reduce((a, b) => a + b, 0)
        return [sum(0.86, 0.56, 0.1, 0.1), sum(0.85, 0.8, 0.05, 0.09), sum(0.9, 0.8, 0.05, 0.09)]
      })
    await expect.poll(async () => (await read())[0]).toBeGreaterThan(0)
    const base = await read(),
      r = await lake.boundingBox()
    await page.mouse.move(r.x + r.width * 0.9, r.y + r.height * 0.61)
    await page.mouse.move(r.x + r.width * 0.9, r.y + r.height * 0.835)
    await expect.poll(async () => (await read()).map((n, i) => n !== base[i])).toEqual([false, true, true])
    await expect.poll(read).toEqual(base)
  })
}

for(const width of [1440,390,320])for(const theme of ['light','dark'])test('Contact uses a living painted lake at '+width+' '+theme,async({page})=>{
  await page.setViewportSize({width,height:width===320?670:844})
  await page.addInitScript(value=>localStorage.setItem('portfolio-theme-choice',value),theme)
  const requests=[]
  page.on('request',request=>requests.push(request.url()))
  await page.goto('/#contact')
  const contact=page.locator('#contact'),lake=contact.locator('canvas.lake')
  await expect.poll(()=>lake.evaluate(el=>el.getContext('2d').getImageData(el.width/2,el.height/2,1,1).data[3])).toBeGreaterThan(0)
  expect(requests.some(url=>url.includes('lake-ink-scroll.webp'))).toBe(true)
  expect(requests.some(url=>/lake-(light|dark)\.webp/.test(url))).toBe(false)
  await expect(contact.locator('.lake-painted-skiff')).toHaveCount(0)
  const motion=contact.locator('.ink-life.ink-lake')
  const boat=motion.locator('.boat-tale')
  await expect(boat).toHaveCount(1)
  await expect(boat).toHaveAttribute('viewBox','0 0 280 68')
  await expect(motion).toHaveAttribute('data-playing','')
  await expect(motion).toHaveCSS('pointer-events','none')
  await expect(motion).toHaveAttribute('aria-hidden','true')
  await expect(contact.locator('.magpie-bridge')).toHaveCount(1)
  await expect(contact.locator('.ink-flight')).toHaveCount(1)
  await expect(boat).toBeInViewport()
  const crossing=boat.locator('.skiff')
  await expect(crossing).toHaveCSS('animation-duration','23s')
  const pose=()=>crossing.evaluate(el=>getComputedStyle(el).transform)
  const first=await pose()
  await expect.poll(pose).not.toBe(first)
  // The inner portion of the old baked-in boat is replaced by the same
  // neighbouring water pixels: only the original animated SVG remains.
  const difference=await lake.evaluate(el=>{
    const scale=Math.max(el.width/1600,el.height/800),x=(el.width-1600*scale)/2,y=el.height-800*scale
    const ctx=el.getContext('2d'),size=Math.max(2,Math.round(12*scale))
    const sample=(u,v)=>ctx.getImageData(Math.round(x+u*scale),Math.round(y+v*scale),size,size).data
    const a=sample(490,625),b=sample(700,625)
    return a.reduce((sum,c,i)=>sum+Math.abs(c-b[i]),0)/a.length
  })
  expect(difference).toBeLessThan(5)
  await expect(lake).toHaveAttribute('aria-hidden','true')
  if(theme==='dark')await expect(lake).toHaveCSS('filter',/invert\(1\)/)
  await expect(contact.locator('#contact-title')).toBeVisible()
  await expect(contact.locator('#contact-title')).toHaveText("Let’s Connect")
  const links=contact.getByRole('link')
  await expect(links).toHaveCount(3)
  await expect(links.nth(0)).toHaveAttribute('href','mailto:giovannipeila67@gmail.com')
  await expect(links.nth(1)).toHaveAttribute('href','https://linkedin.com/in/giovanni-p-60a9973a5')
  await expect(links.nth(2)).toHaveAttribute('href','https://github.com/Giovanni-67')
  for(const link of await links.all()){
    await link.scrollIntoViewIfNeeded()
    await expect.poll(()=>link.evaluate(el=>{
      const b=el.getBoundingClientRect()
      return b.left>=0&&b.right<=innerWidth+1&&document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('a')===el
    })).toBe(true)
  }
})

test('water interaction leaves the cleared lake plate unchanged and honors reduced motion',async({page})=>{
  await page.goto('/#contact')
  const lake=page.locator('canvas.lake')
  await expect.poll(()=>lake.evaluate(el=>el.getContext('2d').getImageData(el.width/2,el.height/2,1,1).data[3])).toBeGreaterThan(0)
  const painting=()=>lake.evaluate(el=>el.toDataURL())
  const r=await lake.boundingBox()
  const s=Math.max(r.width/1600,r.height/800),w=1600*s,h=800*s,dx=(r.width-w)/2,dy=r.height-h
  await page.mouse.move(r.x+dx+w*.31,r.y+dy+h*.55)
  const before=await painting()
  await page.mouse.move(r.x+dx+w*.31,r.y+dy+h*.80)
  // Open water where the painted skiff used to be must respond, then settle back to the same plate.
  await expect.poll(async()=>await painting()!==before,{timeout:1000}).toBe(true)
  await expect.poll(async()=>await painting()===before,{timeout:3000}).toBe(true)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('.ink-life.ink-lake')).not.toHaveAttribute('data-playing','')
  await expect(page.locator('.boat-tale .skiff')).toHaveCSS('transform','matrix(1, 0, 0, 1, 125, 36)')
  await expect(page.locator('.boat-tale .skiff')).toBeVisible()
  await expect(page.locator('.boat-tale .skiff')).toHaveCSS('animation-name','none')
  await page.mouse.move(r.x+r.width*.9,r.y+r.height*.62)
  await page.mouse.move(r.x+r.width*.9,r.y+r.height*.85)
  await page.waitForTimeout(450)
  expect(await painting()).toBe(before)
})

test('the background stories pause out of view and respect motion changes', async ({ page }) => {
  await page.goto('/#about')
  const scenes = page.locator('.ink-life')
  await expect(scenes).toHaveCount(5)
  for (const id of ['about', 'work', 'experience', 'skills','contact']) {
    const scene = page.locator('#' + id + (id === 'experience' ? ' .river .ink-life' : ' .ink-life'))
    await scene.evaluate(el => el.scrollIntoView({behavior: 'instant', block: 'center'}))
    if (id === 'experience') {
      await page.getByRole('tablist', { name: 'Experience timeline' }).getByRole('tab').filter({hasText:'CSAI Club, Cal Poly'}).click()
      await expect(page.locator('#career-detail')).toContainText('CSAI')
      await expect(scene.locator('.river-tiger')).toBeInViewport({ ratio: .95 })
      await expect(scene.locator('.ink-dragon')).toHaveCount(0)
    }
    await expect(scene).toHaveCSS('pointer-events', 'none')
    await expect(scene).toHaveAttribute('aria-hidden', 'true')
    await expect.poll(() => scene.evaluate(el =>
      el.getAnimations({ subtree: true }).some(a => a.playState === 'running')
    )).toBe(true)
  }
  await expect.poll(() => page.locator('#about .ink-life').evaluate(el =>
    el.getAnimations({ subtree: true }).every(a => a.playState === 'paused')
  )).toBe(true)
  await page.emulateMedia({reducedMotion: 'reduce'})
  await expect(page.locator('.ink-life:not(.ink-lake):visible')).toHaveCount(0)
  await expect(page.locator('.ink-lake .boat-tale')).toBeVisible()
  await expect(page.locator('.ink-lake .magpie-bridge')).toBeHidden()
  await expect(page.locator('.ink-lake .ink-flight')).toBeHidden()
  await page.emulateMedia({reducedMotion: 'no-preference'})
  await page.locator('#experience .handscroll').evaluate(el => el.scrollIntoView({behavior: 'instant', block: 'center'}))
  const tail = page.locator('#experience .tiger-tail')
  const pose = () => tail.evaluate(el => getComputedStyle(el).transform)
  const initial = await pose()
  await expect.poll(pose).not.toBe(initial)
})

test('the painted lake tells both tales and pauses all decorative motion away from Contact',async({page})=>{
  await page.goto('/#contact')
  const contact=page.locator('#contact')
  const scene=contact.locator('.ink-life.ink-lake')
  await expect(scene).toHaveAttribute('data-playing','')
  const boat=scene.locator('.boat-tale')
  const pose=async time=>boat.evaluate((el,ms)=>{
    for(const a of el.getAnimations({subtree:true})){a.pause();a.currentTime=ms}
    const css=s=>getComputedStyle(el.querySelector(s))
    const ring=el.querySelector('.sword-ring').getBoundingClientRect()
    const hull=el.querySelector('.skiff').getBoundingClientRect()
    return {cross:hull.x,rock:css('.skiff-rock').transform,gesture:css('.boatman').transform,splash:css('.sword-ring').opacity,notch:css('.boat-notch').opacity,sword:css('.lost-sword').opacity,ring:ring.x+ring.width/2}
  },time)
  const before=await pose(2500),drop=await pose(5750),after=await pose(17000)
  expect(drop.cross).toBeGreaterThan(before.cross)
  expect(after.cross).toBeGreaterThan(drop.cross+60)
  expect(drop.rock).not.toEqual(before.rock)
  expect(drop.gesture).not.toEqual(before.gesture)
  expect(Number(drop.splash)).toBeGreaterThan(.3)
  expect((await pose(7600)).ring).toBeCloseTo(drop.ring,1)
  expect(Number(after.notch)).toBeGreaterThan(.5)
  expect(Number(after.splash)).toBe(0)
  expect(Number(after.sword)).toBe(0)
  const bridge=contact.locator('.magpie-bridge')
  const qixi=async time=>bridge.evaluate((el,ms)=>{
    for(const a of el.getAnimations({subtree:true})){a.pause();a.currentTime=ms}
    return getComputedStyle(el.querySelector('.qixi-pair')).opacity
  },time)
  expect(Number(await qixi(0))).toBe(0)
  expect(Number(await qixi(7000))).toBeGreaterThan(.8)
  // Reload after manipulating the animation objects so the actual CSS
  // observation/visibility state controls the native animation clocks.
  await page.reload()
  await expect(scene).toHaveAttribute('data-playing','')
  await expect.poll(()=>scene.evaluate(el=>el.getAnimations({subtree:true}).some(a=>a.playState==='running'))).toBe(true)
  await page.locator('#about').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
  await expect(scene).not.toHaveAttribute('data-playing','')
  await expect.poll(()=>scene.evaluate(el=>el.getAnimations({subtree:true}).every(a=>a.playState==='paused'))).toBe(true)
})

for (const width of [320, 1440]) {
  test(`Experience changes the painted scene with the selected entry at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/#experience')
    const tabs = page.getByRole('tablist', { name: 'Experience timeline' }).getByRole('tab')
    const painting = page.locator('#experience .river')
    const story = painting.locator('.ink-river > *')
    await expect(tabs).toHaveCount(4)
    await expect(tabs.first()).toHaveAttribute('aria-selected','true')
    await tabs.first().press('Home')
    for (const [index, name] of ['stump-tale', 'river-panda', 'lotus-tale', 'river-tiger'].entries()) {
      if (index) await page.keyboard.press('ArrowRight')
      await expect(tabs.nth(index)).toHaveAttribute('aria-selected', 'true')
      await expect(story).toHaveCount(1)
      await expect(story).toHaveClass(name)
      await painting.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)))
      await expect(story).toBeInViewport({ ratio: .95 })
    }
    await page.keyboard.press('ArrowRight')
    await expect(tabs.first()).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(tabs.last()).toBeFocused()
    await page.getByRole('button', { name: 'Next experience' }).click()
    await expect(story).toHaveClass('stump-tale')
  })
}

test('Experience artwork identity survives reordering and removing a timeline entry', async ({ page }) => {
  // Change the experience list before the real application imports it: no new
  // test-only app or props. The surviving organizations must keep their art.
  await page.route('**/src/data/portfolio.js*', async route => {
    const response = await route.fetch()
    const body = await response.text()
    await route.fulfill({ response, body: body + '\nexperience.splice(0, experience.length, ...["CSAI Club, Cal Poly", "theCoderSchool", "Hack Club"].map(organization => experience.find(entry => entry.organization === organization)));\n' })
  })
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto('/#experience')
  const tabs = page.getByRole('tablist', { name: 'Experience timeline' }).getByRole('tab')
  const painting = page.locator('#experience .river')
  const story = painting.locator('.ink-river > *')
  await expect(tabs).toHaveCount(3)
  for (const [org, scene, progress] of [
    ['CSAI Club, Cal Poly', 'river-tiger', .75],
    ['theCoderSchool', 'stump-tale', .25],
    ['Hack Club', 'river-panda', .5],
  ]) {
    const tab = tabs.filter({ hasText: org })
    await tab.click()
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('tabpanel')).toContainText(org)
    await expect(story).toHaveClass(scene, { timeout: 3000 })
    await expect(story).toHaveCount(1)
    await expect.poll(() => painting.evaluate(el => Number(el.style.getPropertyValue('--progress')))).toBe(progress)
    await painting.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)))
    await expect(story).toBeInViewport({ ratio: .95 })
  }
})

test('the craft inscription belongs to Education and remains decorative',async({page})=>{
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:844})
    await page.goto('/#education')
    const script=page.locator('#education .brush-script')
    await expect(script).toHaveCount(1)
    await expect(script).toHaveAttribute('aria-hidden','true')
    await expect(script.locator('image')).toHaveAttribute('href',/craft\.svg$/)
    await expect(script).toHaveCSS('pointer-events','none')
    await expect(page.locator('#skills .brush-script')).toHaveCount(0)
    await expect(page.locator('#work .brush-script image')).toHaveAttribute('href',/works\.svg$/)
    await expect(script).toBeInViewport()
    const bounds=await script.boundingBox()
    expect(bounds.x).toBeGreaterThanOrEqual(0)
    expect(bounds.x+bounds.width).toBeLessThanOrEqual(width+1)
  }
})

for(const width of [390,320])for(const theme of ['light','dark'])test('the mobile lake fades into the true end of the page at '+width+' '+theme,async({page})=>{
  await page.setViewportSize({width,height:width===390?844:670})
  await page.addInitScript(value=>localStorage.setItem('portfolio-theme-choice',value),theme)
  await page.goto('/#contact')
  const lake=page.locator('canvas.lake')
  await expect.poll(()=>lake.evaluate(el=>{
    const data=el.getContext('2d').getImageData(el.width/2,el.height/2,1,1).data
    return data[3]
  })).toBeGreaterThan(0)
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
  await expect.poll(()=>page.evaluate(()=>Math.abs(document.documentElement.scrollHeight-innerHeight-scrollY))).toBeLessThan(1)
  const edge=await lake.evaluate(el=>Math.abs(el.getBoundingClientRect().bottom-innerHeight))
  expect(edge).toBeLessThan(1)
  await page.waitForTimeout(500)
  // Sample the screenshot actually painted/composited by the browser, not the
  // lake's pre-mask canvas pixels. The final row approaches theme paper;
  // the preceding rows retain increasingly visible water instead of a stripe.
  const png=(await page.screenshot()).toString('base64')
  const paper=theme==='light'?[246,246,242]:[28,29,33]
  const tones=await page.evaluate(async({png,paper})=>{
    const img=new Image();img.src='data:image/png;base64,'+png;await img.decode()
    const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0)
    return [2,14,35,58,78].map(offset=>{
      const data=ctx.getImageData(0,img.height-offset,img.width,1).data
      let total=0
      for(let x=0;x<data.length;x+=4)
        for(let c=0;c<3;c++)total+=Math.abs(data[x+c]-paper[c])
      return total/(img.width*3)
    })
  },{png,paper})
  expect(tones[0]).toBeLessThan(5)
  expect(tones[2]).toBeGreaterThan(tones[1]+2)
  expect(tones[3]).toBeGreaterThan(tones[0]+8)
})

for(const width of [1440,390,320])for(const theme of ['light','dark'])test('scholar brushes and mobile bamboo manuscript preserve their proportions at '+width+' '+theme,async({page})=>{
  await page.setViewportSize({width,height:844})
  await page.emulateMedia({colorScheme:theme,reducedMotion:'reduce'})
  await page.goto('/#education')
  const education=page.locator('#education')
  await expect.poll(()=>education.evaluate(el=>getComputedStyle(el,'::before').backgroundImage)).toContain('scholar-treasures.webp')
  const art=await education.evaluate(el=>[el,el.querySelector('.academic__courses')].map(target=>{
    const paint=getComputedStyle(target,'::before')
    return {image:paint.backgroundImage,size:paint.backgroundSize,position:paint.backgroundPosition,animation:paint.animationName,pointer:paint.pointerEvents,filter:paint.filter}
  }))
  expect(art[0].animation).toBe('none')
  expect(art[0].pointer).toBe('none')
  if(width<=720){
    expect(art[0].size).toBe('auto 100%')
    expect(art[0].position).toMatch(/^100% 0(?:px|%)$/)
    expect(art[1].image).toContain('bamboo-manuscript.webp')
    expect(art[1].size).toBe('contain')
    expect(art[1].position).toBe('50% 50%')
    expect(art[1].pointer).toBe('none')
    if(theme==='dark') expect(art[1].filter).toContain('bamboo-paper-cutout')
  }else{
    expect(art[0].size).toBe('100% auto')
    expect(art[1].image).not.toContain('bamboo-manuscript.webp')
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBe(0)
  await expect(education.getByRole('heading',{name:'Education',exact:true})).toBeVisible()
  await expect(education.getByRole('heading',{name:'Relevant Coursework'})).toBeVisible()
  await expect(education.locator('.coursework button')).toHaveCount(8)
})

for (const viewport of [{width:1440,height:900}, {width:801,height:900}, {width:800,height:900}, {width:768,height:1024}, {width:721,height:900}, {width:720,height:900}, {width:390,height:844}]) {
  for (const colorScheme of ['light','dark']) {
    test.describe(`paired artwork ${viewport.width} ${colorScheme}`, () => {
      test.use({viewport,colorScheme,reducedMotion:'reduce',isMobile:viewport.width<721,hasTouch:viewport.width<721})
      test('Education keeps the brushes and Skills keeps both blossom margins', async ({page}) => {
        await page.goto('/#education')
        const education=page.locator('#education')
        await education.scrollIntoViewIfNeeded()
        await expect(education).toHaveAttribute('data-art-ready','')
        const readPaint=(section,part)=>section.evaluate((node,pseudo)=>{
          const css=getComputedStyle(node,pseudo)
          return {image:css.backgroundImage,mask:css.maskImage,size:css.backgroundSize,position:css.position,pointer:css.pointerEvents}
        },part)
        const right=await readPaint(education,'::before')
        const left=await readPaint(education,'::after')
        expect(right.image).toContain('scholar-treasures.webp')
        if(viewport.width>720) {
          expect(left.image).toContain('academy.webp')
          expect(left.size).toBe('auto 100%')
          expect(left.pointer).toBe('none')
          expect(right.mask).toContain('61%')
        } else {
          const course=await readPaint(education.locator('.academic__courses'),'::before')
          expect(course.image).toContain('bamboo-manuscript.webp')
          expect(left.image).not.toContain('academy.webp')
        }
        const skills=page.locator('#skills')
        await skills.scrollIntoViewIfNeeded()
        await expect(skills).toHaveAttribute('data-art-ready','')
        const coral=await readPaint(skills,'::before')
        const cooler=await readPaint(skills,'::after')
        expect(coral.image).toContain('academy.webp')
        expect(cooler.image).toContain('skills-lower-blossom.webp')
        expect(cooler.pointer).toBe('none')
        expect(cooler.size).toMatch(/^auto /)
        if(viewport.width>720) expect(coral.mask).toContain('65%')
        await expect(skills.getByRole('button',{name:'List',exact:true})).toHaveAttribute('aria-pressed','true')
        await expect(skills.locator('.ink-leaf')).toHaveCount(6)
        await expect(skills.locator('.ink-butterfly')).toHaveCount(2)
        expect(await page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBe(0)
      })
    })
  }
}

test('Skills leaves drift in from both garden margins without adding particles', async ({page}) => {
  await page.goto('/#skills')
  const grove=page.locator('#skills .ink-grove')
  await grove.scrollIntoViewIfNeeded()
  await expect(grove).toHaveAttribute('data-playing','')
  const metrics = await grove.evaluate(el=>{
    const leaves=[...el.querySelectorAll('.ink-leaf')]
    function sample(time){
      for(const leaf of leaves) for(const animation of leaf.getAnimations()){
        animation.pause()
        animation.effect.updateTiming({delay:0})
        animation.currentTime=time
      }
      return leaves.slice(0,2).map(leaf=>{
        const style=getComputedStyle(leaf)
        const matrix=new DOMMatrix(style.transform)
        return {x:matrix.m41,y:matrix.m42,opacity:Number(style.opacity)}
      })
    }
    return {count:leaves.length,early:sample(1000),later:sample(4300)}
  })
  expect(metrics.count).toBe(6)
  expect(metrics.later[0].x).toBeGreaterThan(0)
  expect(metrics.later[1].x).toBeLessThan(0)
  for(const i of [0,1]){
    expect(metrics.later[i].y).toBeGreaterThan(metrics.early[i].y)
    expect(metrics.later[i].opacity).toBeGreaterThan(.3)
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(grove).toBeHidden()
  await expect(grove).not.toHaveAttribute('data-playing','')
})
