import { test, expect } from '@playwright/test'

import { navigate as openNavLink } from './controls'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
})

for (const viewport of [
  { width: 1440, height: 900 },
  { width: 956, height: 1320 },
  { width: 375, height: 812 },
  { width: 1280, height: 650 },
  { width: 1280, height: 800, reducedMotion: 'reduce' },
]) {
  test.describe(`initial navigation layout ${viewport.width}x${viewport.height}`, () => {
  test.use({ viewport: { width: viewport.width, height: viewport.height }, reducedMotion: viewport.reducedMotion || 'no-preference' })
  test(`Work lands flush from above and below without reversing at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.getByRole('link',{name:'Skip to About'}).press('Enter')
    for (const origin of ['about', 'skills', 'contact']) {
      await openNavLink(page, origin[0].toUpperCase() + origin.slice(1))
      const source = page.locator(`#${origin}`)
      // Contact can be shorter or taller than the viewport; anchors clamp at the page end.
      await expect.poll(() => source.evaluate(element => {
        const start = element.getBoundingClientRect().top + scrollY
        return Math.abs(scrollY - Math.min(start, document.documentElement.scrollHeight - innerHeight))
      })).toBeLessThan(1)
      const target = await page.locator('#work').evaluate(element => {
        const anchor = element.parentElement.classList.contains('pin-spacer') ? element.parentElement : element
        return anchor.getBoundingClientRect().top - document.querySelector("#about").getBoundingClientRect().top
      })
      const before = await page.evaluate(() => -document.querySelector("#about").getBoundingClientRect().top)
      await page.evaluate(() => {
        window.navigationPositions = []
        window.recordNavigation = true
        const sample = () => {
          // Measure from the About anchor to detect late layout corrections.
          window.navigationPositions.push(-document.querySelector('#about').getBoundingClientRect().top)
          if (window.recordNavigation) requestAnimationFrame(sample)
        }
        requestAnimationFrame(sample)
      })
      await openNavLink(page, 'Work')
      await expect(page).toHaveURL(/#work$/)
      await expect.poll(() => page.locator('#work').evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
      await expect.poll(() => page.evaluate(target => Math.abs(scrollY - target), target)).toBeLessThan(1)
      // Detect late pin/anchor corrections as well as the initial landing.
      await page.waitForTimeout(300)
      const samples = await page.evaluate(() => { window.recordNavigation = false; return window.navigationPositions })
      const direction = Math.sign(target - before)
      const reversals = samples.slice(1).filter((position, index) => (position - samples[index]) * direction < -2)
      expect(reversals, `No scroll reversals from ${origin}`).toEqual([])
      expect(await page.locator('#work').evaluate(element => Math.abs(element.getBoundingClientRect().top))).toBeLessThan(1)
      const first = page.getByRole('group', { name: 'Project scrolls' })
      await expect(first).toBeInViewport()
      expect((await first.boundingBox()).x).toBeGreaterThanOrEqual(-1)
    }
  })
  })
}

test('the intro starts without a selection and returning to About keeps one selection', async ({ page }) => {
  const nav = page.getByRole('navigation')
  const about = nav.getByRole('radio', { name: 'About', exact: true })
  await expect(nav).toBeHidden()
  await page.getByRole('link', { name: 'Skip to About' }).press('Enter')
  for (const method of ['brand', 'wheel']) {
    const work = nav.getByRole('radio', { name: 'Work', exact: true })
    await work.click()
    await expect(work).toBeChecked()
    if (method === 'brand') await page.getByRole('link', { name: 'Giovanni Peila, back to top' }).click()
    else await page.mouse.wheel(0, -50000)
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)
    await expect(about).toBeChecked()
    await work.hover()
    await work.focus()
    await expect(about).toBeChecked()
    await expect(nav.getByRole('radio',{checked:true})).toHaveCount(1)
  }
})

test('keyboard skip focuses About and repeated Work navigation returns to the gallery', async ({page}) => {
  const work=page.locator('#work')
  const skip=page.getByRole('link',{name:'Skip to About'})
  await skip.focus()
  await skip.press('Enter')
  await expect(page.locator('#about')).toBeFocused()
  await openNavLink(page, 'Work')
  await expect.poll(()=>work.evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(1)
  await page.locator('#contact').scrollIntoViewIfNeeded()
  await page.getByRole('radio',{name:'Work',exact:true}).press('Space')
  await expect.poll(()=>work.evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThan(1)
})
test('a project control click during Work navigation does not strand the page; wheel still interrupts', async ({ page }) => {
  const work = page.locator('#work')
  await page.getByRole('link', { name:'Skip to About' }).press('Enter')
  await openNavLink(page,'About')
  await expect.poll(() => page.locator('#about').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2)
  await openNavLink(page,'Work')
  await page.getByRole('button',{name:'Next project'}).click()
  await expect(page.getByRole('status')).toHaveText(/Exam Registration/)
  await expect.poll(() => work.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2)
  await expect(page.getByRole('link',{name:/^Click to view .+/})).toBeInViewport()
  // A transient alignment before a pending focus scroll is not a landing.
  await page.waitForTimeout(750)
  expect(Math.abs((await work.boundingBox()).y)).toBeLessThan(2)
  // Reverse direction and assert actual wheel input takes ownership, not a late snap.
  await openNavLink(page,'About')
  await expect.poll(() => work.evaluate(el => el.getBoundingClientRect().top)).toBeGreaterThan(30)
  await page.mouse.wheel(0,50000)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY)).toBeLessThan(2)
  await page.waitForTimeout(1000)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY)).toBeLessThan(2)
})

test('a gallery activation recovers either side of a displaced Work landing', async ({page}) => {
  // This test needs the gallery's native, settled landing, not an in-flight section journey.
  // The separate Skip and Work navigation tests cover the new route through About.
  await page.goto('about:blank')
  await page.goto('/#work')
  await page.evaluate(() => document.fonts.ready)
  const work = page.locator('#work')
  for (const offset of [-220, 48]) {
    // Wait for the previous journey to release its final frames before displacing it.
    await page.waitForFunction(async () => {
      const work = document.querySelector('#work')
      const top = work.getBoundingClientRect().top
      if (Math.abs(top) >= 2) return false
      for (let frame = 0; frame < 6; frame++) {
        await new Promise(requestAnimationFrame)
        if (work.getBoundingClientRect().top !== top) return false
      }
      return true
    })
    // Model a scroll-to-expose already applied by the browser before activation.
    await work.evaluate((el,delta)=>window.scrollBy({top:el.getBoundingClientRect().top+delta,behavior:'instant'}),offset)
    expect(Math.abs((await work.boundingBox()).y + offset)).toBeLessThan(2)
    await page.getByRole('button',{name:'Next project'}).press('Enter')
    await expect.poll(async()=>Math.abs((await work.boundingBox()).y)).toBeLessThan(2)
  }
})

test.describe('mobile fallback paper', () => {
  test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme:'dark'})
  test('a moving paper has a single readable copy and action', async ({page}) => {
    await page.getByRole('link',{name:'Skip to About'}).press('Enter')
    await openNavLink(page, 'Work')
    const wall=page.getByRole('group',{name:'Project scrolls'})
    await expect.poll(() => page.locator('#work').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2)
    await page.evaluate(() => {
      window.posterSamples=[]
      let seen=false
      const sample=()=>{
        const wall=document.querySelector('#work .work-wall')
        const papers=[...wall.querySelectorAll('.work-poster')]
        if(papers.length===2){
          seen=true
          window.posterSamples.push({copies:wall.querySelectorAll('.poster-copy').length,
            actions:wall.querySelectorAll('.poster-action').length,
            activeTitle:wall.querySelector('.poster-copy h3')?.textContent,
            translate:getComputedStyle(papers[1]).translate})
        }
        if(!seen || papers.length===2)requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    })
    await page.getByRole('button',{name:'Next project'}).tap()
    await page.waitForTimeout(160)
    await wall.screenshot({path: 'test-results/fallback-moving-midpoint.png'})
    await expect.poll(()=>page.evaluate(()=>window.posterSamples.length)).toBeGreaterThan(2)
    const samples=await page.evaluate(()=>window.posterSamples)
    expect(samples.every(s=>s.copies===1&&s.actions===1&&/Exam Registration/.test(s.activeTitle))).toBeTruthy()
    expect(new Set(samples.map(s=>s.translate)).size).toBeGreaterThan(2)
    await expect(wall.getByRole('link',{name:/^Click to view .+/})).toHaveCount(1)
    await wall.getByRole('link',{name:/^Click to view .+/}).tap()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page).toHaveURL(/#project\/exam/)
  })
  test('vertical touch swipe takes ownership from section navigation', async ({page}) => {
    await page.getByRole('link',{name:'Skip to About'}).press('Enter')
    await openNavLink(page, 'Work')
    await expect.poll(() => page.locator('#work').evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(2)
    await openNavLink(page,'About')
    const client = await page.context().newCDPSession(page)
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:195,y:650}]})
    for(const y of [615,565,510,450,380,310]){
      await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:195,y}]})
      await page.waitForTimeout(22)
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await page.waitForTimeout(1500)
    expect(await page.evaluate(()=>scrollY)).toBeGreaterThan(200)
    await client.detach()
  })
})
