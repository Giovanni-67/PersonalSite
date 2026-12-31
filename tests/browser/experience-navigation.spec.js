import {test,expect} from '@playwright/test'

for(const width of [2500,1440,800,390])test(`Experience remains selectable at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000})
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/#experience')
 const row=page.getByRole('tablist',{name:'Experience timeline'}),tabs=row.getByRole('tab')
 await expect(tabs).toHaveCount(4)
 await expect(tabs.first()).toHaveAttribute('aria-selected','true')
 await expect(tabs.first()).toContainText('Teaching Assistant')
 // Compare layout widths directly. Firefox rounds viewport coordinates differently after a horizontal scroll.
 const widths = () => tabs.evaluateAll(elements => elements.map(el => getComputedStyle(el).width))
 const sizes = await widths()
 if(width>=1100)expect(await row.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThan(3)
 // Every entry, including those in the middle, has a direct click target.
 for(const index of [2,1,3,0]){
  await tabs.nth(index).click()
  await expect(tabs.nth(index)).toHaveAttribute('aria-selected','true')
  await expect(page.getByRole('tabpanel')).toContainText(await tabs.nth(index).locator('.career__organization').innerText())
  const nextSizes = await widths()
  expect(nextSizes).toEqual(sizes)
 }
 await tabs.first().focus()
 await page.keyboard.press('ArrowRight')
 await expect(tabs.nth(1)).toBeFocused()
 await expect(tabs.nth(1)).toHaveAttribute('aria-selected','true')
 await page.keyboard.press('End')
 await expect(tabs.nth(3)).toBeFocused()
 await page.keyboard.press('Home')
 await expect(tabs.first()).toBeFocused()
 const bounds=await row.boundingBox()
 const x=bounds.x+Math.min(bounds.width*.75,270),y=bounds.y+50
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-130,y,{steps:12});await page.mouse.up()
 await expect(tabs.nth(1)).toHaveAttribute('aria-selected','true')
 await expect(row).not.toHaveAttribute('data-scrubbing')
 await page.screenshot({path:`.local/experience-refinement-${width}.png`})
 expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
})

test('normal-motion drags settle on middle entries and rapid arrows stay in sync',async({page})=>{
 await page.setViewportSize({width:800,height:950})
 await page.addInitScript(()=>localStorage.setItem('portfolio-theme-choice','light'))
 await page.goto('/#experience')
 const row=page.getByRole('tablist',{name:'Experience timeline'}),tabs=row.getByRole('tab')
 await expect(tabs.first()).toHaveAttribute('aria-selected','true')
 await tabs.first().press('Home')
 for(const index of [1,2,3]){
  const bounds=await row.boundingBox(),x=bounds.x+bounds.width*.7,y=bounds.y+60
  await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-150,y,{steps:8});await page.mouse.up()
  await expect(tabs.nth(index)).toHaveAttribute('aria-selected','true')
  await expect(tabs.nth(index)).toBeFocused()
  await page.waitForTimeout(500)
  const left=await row.evaluate(el=>el.scrollLeft)
  await page.waitForTimeout(200)
  expect(Math.abs(await row.evaluate(el=>el.scrollLeft)-left)).toBeLessThan(1)
 }
 await page.getByRole('button',{name:'Previous experience'}).click({clickCount:2})
 await expect(tabs.nth(1)).toHaveAttribute('aria-selected','true')
 await expect(page.getByRole('tabpanel')).toContainText('Hack Club')
 await page.waitForTimeout(600)
 const activeBounds=await tabs.nth(1).boundingBox(),rowBounds=await row.boundingBox()
 expect(activeBounds.x).toBeGreaterThanOrEqual(rowBounds.x-1)
 expect(activeBounds.x+activeBounds.width).toBeLessThanOrEqual(rowBounds.x+rowBounds.width+1)
 await page.screenshot({path:'.local/experience-refinement-light.png'})
})

test('river movement follows arrows and retains the real scene across rapid reversals', async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('/#experience')
  const river=page.locator('.river'), bank=page.locator('.river-bank')
  const next=page.getByRole('button',{name:'Next experience'})
  const prev=page.getByRole('button',{name:'Previous experience'})
  // For normal settled moves, both incoming/outgoing travel in input direction.
  for(const sign of [1,1,1,1,-1,-1,-1,-1]){
    await (sign>0?next:prev).click()
    await expect(bank).toHaveCount(1)
    await expect(bank.locator('.ink-life')).toHaveCount(1)
    const delta=await river.evaluate(async el=>{
      const x=el.getBoundingClientRect().x
      for(let i=0;i<5;i++)await new Promise(requestAnimationFrame)
      return el.getBoundingClientRect().x-x
    })
    expect(delta*sign).toBeGreaterThan(0)
    await expect(bank).toHaveCount(0)
  }
  // Freeze the actual rendered phase, reverse, and verify both real nodes
  // begin at exactly their prior pose/opacity rather than jumping to a crop.
  await next.click()
  const before=await page.locator('.river-view').evaluate(el=>{
    const nodes=[...el.querySelectorAll('[data-chapter]')]
    for(const layer of nodes)for(const a of layer.getAnimations()) {a.pause();a.currentTime=380}
    window.__priorRiverNodes=nodes
    return nodes.map(node=>({id:node.dataset.chapter,x:node.getBoundingClientRect().x,opacity:Number(getComputedStyle(node).opacity)}))
  })
  await prev.click()
  const after=await page.locator('.river-view').evaluate(el=>{
    const nodes=[...el.querySelectorAll('[data-chapter]')]
    for(const layer of nodes)for(const a of layer.getAnimations()){a.pause();a.currentTime=0}
    const result=nodes.map(node=>({id:node.dataset.chapter,x:node.getBoundingClientRect().x,opacity:Number(getComputedStyle(node).opacity),retained:window.__priorRiverNodes.includes(node)}))
    for(const layer of nodes)for(const a of layer.getAnimations())a.play()
    return result
  })
  expect(after).toHaveLength(2)
  for(const layer of before){
    const same=after.find(el=>el.id===layer.id)
    expect(same.retained).toBe(true)
    expect(Math.abs(same.x-layer.x)).toBeLessThan(2)
    expect(Math.abs(same.opacity-layer.opacity)).toBeLessThan(.03)
  }
  await expect(bank).toHaveCount(0)
  await expect(page.getByRole('tab',{selected:true})).toContainText('Teaching Assistant')
  await expect(river.locator('.stump-tale')).toBeVisible()
})
