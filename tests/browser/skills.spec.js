import {test,expect} from '@playwright/test'
const headings=['Programming and Web','Frameworks and Data','Tools and Platforms','Project Integrations']
for(const theme of ['light','dark'])test('grouped equal lanterns and adjacent project evidence in '+theme,async({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.addInitScript(value=>localStorage.setItem('portfolio-theme-choice',value),theme)
  await page.goto('/#skills')
  const section=page.locator('#skills')
  await expect(section.locator('.skill-group-heading')).toHaveText(headings)
  const lamps=section.locator('.skill-lantern')
  await expect(lamps).toHaveCount(27)
  await expect(lamps.locator('canvas[data-painted=true]')).toHaveCount(27,{timeout:20000})
  const rows=await section.locator('.skill-group').evaluateAll(groups=>groups.map(g=>g.querySelectorAll('.skill-lantern').length))
  expect(rows).toEqual([7,8,7,5])
  const paint=await lamps.evaluateAll(nodes=>nodes.map(button=>{
    const canvas=button.querySelector('canvas'), label=button.querySelector('.skill-lantern-label'), c=getComputedStyle(canvas), l=getComputedStyle(label)
    return {width:c.width,filter:c.filter,opacity:c.opacity,size:l.fontSize,weight:l.fontWeight,color:l.color}
  }))
  expect(paint.every(a=>JSON.stringify(a)===JSON.stringify(paint[0])&&a.opacity==='1')).toBeTruthy()
  if(theme==='light'){
    const filter=section.getByRole('combobox',{name:'Skills by project'})
    await filter.click()
    const choices=page.locator('.skill-options[data-open]')
    await expect(choices).toBeVisible()
    const style=await choices.evaluate(el=>({transition:getComputedStyle(el).transitionProperty,glass:getComputedStyle(el).backdropFilter}))
    expect(style.transition).toContain('opacity');expect(style.glass).toBe('none')
    await page.keyboard.press('Escape')
    await expect(choices).toHaveCount(0)
    await expect(filter).toBeFocused()
  }
  const pair=section.getByRole('button',{name:'HTML/CSS',exact:true})
  await pair.scrollIntoViewIfNeeded()
  const before=await page.evaluate(()=>scrollY)
  await pair.click()
  await expect(pair).toHaveAttribute('aria-pressed','true')
  const card=section.getByRole('complementary',{name:'HTML/CSS project evidence'})
  await expect(card.getByRole('link',{name:'SLO Opportunities',exact:true})).toHaveAttribute('href','#project/slo')
  const [buttonBox,cardBox]=await Promise.all([pair.boundingBox(),card.boundingBox()])
  expect(cardBox.y-buttonBox.y-buttonBox.height).toBeGreaterThanOrEqual(0)
  expect(cardBox.y-buttonBox.y-buttonBox.height).toBeLessThan(25)
  expect(Math.abs(await page.evaluate(()=>scrollY)-before)).toBeLessThan(3)
  await expect(card).not.toContainText(/[â†—â†‘]/)
  await page.keyboard.press('Escape')
  await expect(card).toHaveCount(0)
  await expect(pair).toBeFocused()
  await pair.press('Enter')
  await expect(card).toBeVisible()
  await card.getByRole('link',{name:'SLO Opportunities'}).click()
  await expect(page.getByRole('dialog')).toHaveAccessibleName('SLO Opportunities')
  await page.getByRole('button',{name:'Back To Projects'}).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('#work-title')).toBeInViewport()
})

test('reduced-motion list and rapid switching preserve selection and accessible rows',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/#skills')
  const section=page.locator('#skills')
  await expect(section.getByRole('button',{name:'List',exact:true})).toHaveAttribute('aria-pressed','true')
  await expect(section.locator('.skill-group-heading')).toHaveText([...headings,'Areas Of Interest'])
  await expect(section.locator('.skill-list-item')).toHaveCount(27)
  await expect(section).toContainText('System design')
  await expect(section).not.toContainText(/Concepts explored|Currently expanding|Binary trees|TCP sockets|Multithreading|race conditions/i)
  const qwen=section.getByRole('button',{name:'Qwen'})
  await qwen.press('Enter')
  await expect(section.locator('.skill-proof')).toContainText('Transcribes')
  await expect(section.locator('.skill-proof a')).toHaveAttribute('href','#project/newton')
  const lanterns=section.getByRole('button',{name:'Lanterns',exact:true}),list=section.getByRole('button',{name:'List',exact:true})
  for(let i=0;i<2;i++){
    await lanterns.click()
    await expect(section.locator('.skill-lantern')).toHaveCount(27)
    await expect(section.locator('.skill-list-item')).toHaveCount(0)
    await expect(qwen).toHaveAttribute('aria-pressed','true')
    await list.click()
    await expect(section.locator('.skill-list-item')).toHaveCount(27)
    await expect(section.locator('.skill-lantern')).toHaveCount(0)
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
})

for(const width of [320,390,720])test('phone skill filters preserve group membership and fit at '+width,async({page})=>{
  await page.setViewportSize({width,height:844})
  await page.goto('/#skills')
  const picker=page.locator('#skills select'), section=page.locator('#skills')
  await expect(picker.locator('option')).toHaveCount(7)
  for(const index of [1,2,3,4,5,6,0]){
    await picker.selectOption({index})
    const lamps=section.locator('.skill-lantern')
    await expect(lamps.first()).toBeVisible()
    expect(await lamps.evaluateAll(nodes=>nodes.every(button=>{
      const a=button.querySelector('.skill-lantern-label'),box=a.getBoundingClientRect()
      return box.left>=-1&&box.right<=innerWidth+1&&a.scrollWidth<=a.clientWidth+1
    }))).toBeTruthy()
    expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
  }
  await picker.selectOption({index:1})
  const qwen=section.getByRole('button',{name:'Qwen'})
  await qwen.scrollIntoViewIfNeeded()
  await expect(section.locator('[data-catching],[data-flight]')).toHaveCount(0)
  await qwen.click({trial:true})
  await expect(qwen).toBeInViewport({ratio:1})
  const before=await qwen.boundingBox()
  const oldY=await page.evaluate(()=>scrollY);await qwen.click()
  await expect(section.locator('.skill-proof a')).toHaveAttribute('href','#project/newton')
  expect(Math.abs(await page.evaluate(()=>scrollY)-oldY)).toBeLessThan(3)
  await page.waitForTimeout(500)
  expect(Math.abs((await qwen.boundingBox()).y-before.y)).toBeLessThanOrEqual(2)
  expect(Math.abs(await page.evaluate(()=>scrollY)-oldY)).toBeLessThan(3)
  const bbox=await section.locator('.skill-proof').boundingBox()
  expect(bbox.x).toBeGreaterThanOrEqual(0);expect(bbox.x+bbox.width).toBeLessThanOrEqual(width+1)
})

// The target itself, not scrollY, is the visible anchor. Replacing an earlier
// card shrinks the page above the newly clicked lantern.
for(const scenario of [{width:1440,height:900,first:'Python'},{width:390,height:844,first:'HTML/CSS'}])
test('changing evidence keeps the activated lantern stable at '+scenario.width,async({page})=>{
  await page.setViewportSize({width:scenario.width,height:scenario.height})
  await page.goto('/#skills')
  const section=page.locator('#skills')
  const button=name=>section.getByRole('button',{name,exact:true})
  await button(scenario.first).click()
  const checkActivation=async(name,pressed)=>{
    const target=button(name)
    await target.scrollIntoViewIfNeeded()
    const before=await target.boundingBox()
    await target.click()
    await expect(target).toHaveAttribute('aria-pressed',String(pressed))
    const after=await target.boundingBox()
    expect(Math.abs(after.y-before.y)).toBeLessThanOrEqual(2)
    await page.waitForTimeout(350)
    expect(Math.abs((await target.boundingBox()).y-before.y)).toBeLessThanOrEqual(2)
  }
  // Observe actual responsive paint origin, not merely unchanged CSS class.
  const qwen=button('Qwen')
  await qwen.scrollIntoViewIfNeeded()
  await expect(section.locator('#skill-evidence')).toBeVisible()
  const paint=()=>section.evaluate(el=>{
    const p=getComputedStyle(el,'::before')
    return {size:p.backgroundSize,mask:p.maskSize,origin:el.getBoundingClientRect().top+parseFloat(p.backgroundPositionY)}
  })
  const qinghua=await paint()
  const motion=section.evaluate(el=>new Promise(resolve=>{
    const frames=[],start=performance.now()
    function sample(){
      const card=el.querySelector('.skill-paper-shell')
      frames.push({count:el.querySelectorAll('.skill-evidence').length,active:el.querySelectorAll('.skill-evidence:not([inert])').length,opacity:card?Number(getComputedStyle(card).opacity):null})
      if(performance.now()-start<650)requestAnimationFrame(sample);else resolve(frames)
    }
    requestAnimationFrame(sample)
  }))
  await checkActivation('Qwen',true)
  const frames=await motion
  expect(frames.every(f=>f.count<=2 && f.active===1)).toBeTruthy()
  expect(frames.some(f=>f.count===2)).toBeTruthy()
  expect(frames.some(f=>f.opacity>0&&f.opacity<.98)).toBeTruthy()
  const afterPaint=await paint()
  expect(afterPaint.size).toBe(qinghua.size);expect(afterPaint.mask).toBe(qinghua.mask)
  expect(Math.abs(afterPaint.origin-qinghua.origin)).toBeLessThanOrEqual(2)
  await page.waitForTimeout(950)
  expect(Math.abs((await paint()).origin-qinghua.origin)).toBeLessThanOrEqual(2)
  await expect(section.locator('#skill-evidence a')).toHaveAttribute('href','#project/newton')
  await checkActivation('Qwen',false)
  await checkActivation('Qwen',true)
  await checkActivation(scenario.first,true)
  const start=await page.evaluate(()=>scrollY)
  await page.mouse.wheel(0,400)
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(start+100)
  await page.waitForTimeout(1400)
  expect(await page.evaluate(()=>scrollY)).toBeGreaterThan(start+100)
})

test('Skills anchor correction is not undone by a recently arrived navigation',async({page})=>{
  await page.setViewportSize({width:1440,height:1200})
  await page.goto('/#about')
  await page.getByRole('radio',{name:'Skills',exact:true}).click()
  await expect.poll(()=>page.locator('#skills').evaluate(el=>Math.abs(el.getBoundingClientRect().top)),{timeout:15000}).toBeLessThan(2)
  const python=page.getByRole('button',{name:'Python',exact:true}),react=page.getByRole('button',{name:'React',exact:true})
  await python.click()
  await expect(python).toHaveAttribute('aria-pressed','true')
  const before=await react.boundingBox()
  expect(before.y).toBeLessThan(1150)
  // The previous paper may still be opening, moving the not-yet-pressed
  // row smoothly. Record the actual hit target at physical pointerdown,
  // rather than a stale box from an earlier animation frame.
  await page.evaluate(()=>document.addEventListener('pointerdown',event=>{
    const button=event.target.closest('.skill-lantern')
    window.__skillsTestDown={name:button?.getAttribute('aria-label'),top:button?.getBoundingClientRect().top}
  },{once:true,capture:true}))
  await page.mouse.click(before.x+before.width/2,Math.min(before.y+before.height/2,1160))
  await expect(react).toHaveAttribute('aria-pressed','true')
  const down=await page.evaluate(()=>window.__skillsTestDown)
  expect(down.name).toBe('React')
  for(const ms of [350,1200]){
    await page.waitForTimeout(ms)
    expect(Math.abs((await react.boundingBox()).y-down.top)).toBeLessThanOrEqual(2)
  }
})
