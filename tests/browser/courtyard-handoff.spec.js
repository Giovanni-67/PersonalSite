import { test, expect } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

test.beforeAll(() => mkdir('.local/cinematic-performance', {recursive: true}))

const heroOf = page => page.locator('.courtyard-scroll')
async function ready(page) {
  await expect(heroOf(page)).toHaveAttribute('data-scene-ready', 'true', { timeout: 30000 })
}
async function trigger(page) {
  await page.mouse.move(500, 350)
  await page.mouse.wheel(0, 32)
  await expect(heroOf(page)).toHaveAttribute('data-state', /loading|playing/)
}

test('one downward gesture plays automatically, ignores scrubbing, and resets directly for replay', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/')
  await ready(page)
  const hero = heroOf(page)
  const layout = await hero.evaluate(el => ({height: el.offsetHeight, viewport: innerHeight}))
  expect(Math.abs(layout.height - layout.viewport)).toBeLessThan(2)
  await page.screenshot({path: '.local/cinematic-performance/hero-dark.png'})
  await trigger(page)
  await expect(hero).toHaveAttribute('data-state', 'playing')
  await expect.poll(() => hero.getAttribute('data-progress'), {timeout: 12000}).not.toBe('0.00000')
  await expect.poll(async () => Number(await hero.getAttribute('data-progress')), {timeout: 18000}).toBeGreaterThan(.65)
  await page.screenshot({path: '.local/cinematic-performance/character-dark.png'})
  const before = Number(await hero.getAttribute('data-progress'))
  await page.mouse.wheel(0, 1800)
  await page.mouse.wheel(0, -1800)
  const after = Number(await hero.getAttribute('data-progress'))
  expect(after).toBeGreaterThanOrEqual(before)
  expect(after - before).toBeLessThan(.2)
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(hero).toHaveAttribute('data-state', 'complete', { timeout: 25000 })
  await expect(page.getByRole('heading', {name: 'About', exact: true})).toBeInViewport()
  await page.screenshot({path: '.local/cinematic-performance/about-after.png'})
  await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'}))
  await expect(hero).toHaveAttribute('data-state', 'idle')
  await expect(hero).toHaveAttribute('data-progress', '0.00000')
  await page.waitForTimeout(500) // Ignore residual wheel inertia after returning to the entrance.
  await trigger(page)
  await expect(hero).toHaveAttribute('data-state', 'playing')
  await page.getByRole('button', {name: 'Skip introduction'}).click()
  await expect(hero).toHaveAttribute('data-state', 'complete')
  await expect(page.getByRole('heading', {name: 'About', exact: true})).toBeInViewport()
  expect(errors).toEqual([])
})

test('navigation can exit the introduction and direct links do not start it', async ({ page }) => {
  await page.goto('/')
  await ready(page)
  await trigger(page)
  await page.getByRole('navigation').getByRole('link', {name: 'Work', exact: true}).click()
  await expect(heroOf(page)).toHaveAttribute('data-state', 'complete')
  await expect(page.getByRole('heading', {name: 'Projects', exact: true})).toBeInViewport()
  await page.goto('/#about')
  await expect(page.getByRole('heading', {name: 'About', exact: true})).toBeInViewport()
  await expect(heroOf(page)).not.toHaveAttribute('data-state', 'playing')
})

test('mobile touch starts playback and reduced motion keeps normal scrolling', async ({ page }) => {
  await page.setViewportSize({width: 390, height: 640})
  await page.addInitScript(() => localStorage.setItem('portfolio-theme-choice', 'light'))
  await page.goto('/')
  await ready(page)
  await page.screenshot({path: '.local/cinematic-performance/hero-mobile-light.png'})
  await page.evaluate(() => {
    window.dispatchEvent(new TouchEvent('touchstart', {touches: [new Touch({identifier: 1, target: document.body, clientX: 180, clientY: 500})]}))
    window.dispatchEvent(new TouchEvent('touchmove', {cancelable: true, touches: [new Touch({identifier: 1, target: document.body, clientX: 180, clientY: 460})]}))
  })
  await expect(heroOf(page)).toHaveAttribute('data-state', 'playing')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', {name: 'About', exact: true})).toBeInViewport()
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.goto('/')
  await expect(heroOf(page)).toHaveAttribute('data-rendered', 'true')
  await page.locator('body').click({position: {x: 10, y: 300}})
  await page.keyboard.press('PageDown')
  await expect(heroOf(page)).not.toHaveAttribute('data-state', 'playing')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
})


test('slow media can be skipped and a failed video never traps scrolling', async ({ page }) => {
  await page.route('**/courtyard-*.mp4', async route => {
    await new Promise(resolve => setTimeout(resolve, 2500))
    await route.abort()
  })
  await page.goto('/')
  await page.mouse.move(500, 350)
  await page.mouse.wheel(0, 32)
  await expect(heroOf(page)).toHaveAttribute('data-state', 'loading')
  await page.getByRole('button', {name: 'Skip introduction'}).click()
  await expect(page.getByRole('heading', {name: 'About', exact: true})).toBeInViewport()
  await page.evaluate(() => scrollTo({top: 0, behavior: 'instant'}))
  await page.waitForTimeout(500)
  await page.mouse.wheel(0, 32)
  await expect(heroOf(page)).toHaveAttribute('data-state', 'complete', {timeout: 25000})
  await expect(page.getByRole('heading', {name: 'About', exact: true})).toBeInViewport()
})

test('video is selected for framing and a theme change retains playback time without loading 3D assets', async ({ page }) => {
  const assets = []
  page.on('request', request => assets.push(request.url()))
  await page.goto('/')
  await ready(page)
  await trigger(page)
  await expect(heroOf(page)).toHaveAttribute('data-state', 'playing')
  await page.waitForTimeout(1500)
  const before = await page.locator('video').evaluate(v => v.currentTime)
  await page.getByRole('button', {name: /Change theme/}).click()
  await expect.poll(() => page.locator('video').evaluate(v => v.currentTime)).toBeGreaterThanOrEqual(before)
  await expect(page.locator('video')).toHaveAttribute('src', /light-desktop/)
  expect(assets.some(url => /wukong.glb|pagoda.glb|courtyard-sky.hdr/.test(url))).toBe(false)
  await page.keyboard.press('Escape')
})
