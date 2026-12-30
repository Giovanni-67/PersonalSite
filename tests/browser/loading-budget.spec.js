import { test, expect } from '@playwright/test'
import { navigate } from './controls'

test('opening defers distant artwork and skipping avoids the encounter', async ({ page }) => {
  const requests = []
  page.on('request', request => requests.push(request.url()))
  await page.goto('/')
  await expect(page.locator('#top')).toHaveAttribute('data-state', 'intro')
  expect(requests.some(url => /academy|scholar-treasures|bamboo-manuscript|skills-lower-blossom|lake-ink-scroll|panorama-|scroll-scenes/.test(url))).toBe(false)
  await page.getByRole('link', { name: 'Skip to About' }).press('Enter')
  await expect(page.locator('#about')).toBeFocused()
  await navigate(page, 'Work')
  await expect.poll(() => requests.some(url => url.includes('scroll-scenes.webp'))).toBe(true)
  expect(requests.some(url => url.includes('encounter-'))).toBe(false)
})

for(const [width,height,shape] of [[1440,900,'desktop'],[390,844,'portrait']])test('fast connection waits for explicit encounter intent at '+width,async({page})=>{
  await page.setViewportSize({width,height})
  await page.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g',saveData:false}}))
  const requests=[]
  page.on('request',request=>requests.push(request.url()))
  await page.goto('/')
  const hero=page.locator('#top')
  await expect(hero).toHaveAttribute('data-state','resting',{timeout:30000})
  // No source means neither metadata nor media byte ranges can begin
  // during an idle visit, even if a browser ignores preload hints.
  await page.waitForTimeout(1200)
  await expect(hero.locator('video')).not.toHaveAttribute('src')
  expect(requests.some(url=>/encounter-.*\.mp4/.test(url))).toBe(false)
  expect(await page.evaluate(()=>performance.getEntriesByType('resource').some(entry=>/encounter-.*\.mp4/.test(entry.name)))).toBe(false)
  await page.keyboard.press('PageDown')
  await expect(hero.locator('video')).toHaveAttribute('src',new RegExp(shape+'\\.mp4'))
  await expect.poll(()=>requests.some(url=>new RegExp('encounter-.*'+shape+'\\.mp4').test(url))).toBe(true)
  await expect(hero).toHaveAttribute('data-state','playing',{timeout:20000})
  await page.keyboard.press('Escape')
  await expect(page.locator('#about')).toBeInViewport({timeout:4000})
})

test('data saver waits for explicit playback at tablet width', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }))
  await page.goto('/')
  const hero = page.locator('#top')
  await expect(hero).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
  await expect(hero.locator('video')).not.toHaveAttribute('src')
  await page.keyboard.press('PageDown')
  await expect(hero).toHaveAttribute('data-state', 'playing')
  await expect(hero.locator('video')).toHaveAttribute('src', /desktop-lite\.mp4/)
})

test('mobile 3G uses the portrait film and reveals About after escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { effectiveType: '3g' } }))
  await page.goto('/')
  await expect(page.locator('#top')).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
  await page.keyboard.press('PageDown')
  await expect(page.locator('video')).toHaveAttribute('src', /portrait-lite\.mp4/)
  await expect(page.locator('#top')).toHaveAttribute('data-state', 'playing')
  await page.keyboard.press('Escape')
  await expect(page.locator('#about-heading')).toBeInViewport()
  await expect(page.locator('#about-heading').locator('..')).toHaveCSS('opacity', '1')
})

test('phone opening defers both Education crops and the lower Skills blossom',async({page})=>{
  await page.setViewportSize({width:390,height:844})
  const requests=[]
  page.on('request',request=>requests.push(request.url()))
  await page.goto('/')
  await expect(page.locator('#top')).toHaveAttribute('data-state','intro')
  await expect(page.locator('#education')).not.toHaveAttribute('data-art-ready','')
  expect(await page.locator('#education .academic__courses').evaluate(el=>getComputedStyle(el,'::before').backgroundImage)).toBe('none')
  expect(requests.some(url=>/scholar-treasures|bamboo-manuscript|skills-lower-blossom/.test(url))).toBe(false)
  await page.goto('/#education')
  await expect.poll(()=>requests.some(url=>url.includes('scholar-treasures.webp'))).toBe(true)
  await expect.poll(()=>requests.some(url=>url.includes('bamboo-manuscript.webp'))).toBe(true)
  await expect.poll(()=>page.locator('#education .academic__courses').evaluate(el=>getComputedStyle(el,'::before').backgroundImage)).toContain('bamboo-manuscript.webp')
})
