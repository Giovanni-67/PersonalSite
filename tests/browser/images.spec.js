import { test, expect } from '@playwright/test'

test('all six scrolls use distinct paintings without inset photos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const photos = []
  page.on('request', request => {
    if (request.url().includes('/assets/projects/gallery/')) photos.push(request.url())
  })
  await page.goto('/#work')
  const wall = page.getByRole('group', { name: 'Project scrolls' })
  await expect(wall).toHaveAttribute('data-ready', 'true')
  await expect(wall.locator('img')).toHaveCount(0)
  const scene = wall.locator('.work-poster')
  await expect(scene).toHaveCSS('background-image', /scroll-scenes.webp/)
  for (const position of ['0% 0%', '100% 0%', '100% 50%', '0% 50%', '0% 100%', '100% 100%']) {
    await expect(scene).toHaveCSS('background-position', position)
    await wall.press('Enter')
    await expect(page.locator('.study-landscape .scroll-scene')).toHaveCSS('background-position', position)
    const variant = new URL(page.url()).hash.split('/').pop()
    const landscape = page.locator('.study-landscape')
    const dimensions = await landscape.locator('.scroll-scene').evaluate(async node => {
      const image = new Image()
      image.src = getComputedStyle(node, '::after').backgroundImage.slice(5, -2)
      await image.decode()
      return [new URL(image.src).pathname.split('/').pop(), image.naturalWidth]
    })
    expect(dimensions).toEqual(['study-' + variant + '.webp', 2560])
    const tint = () => landscape.evaluate(node => {
      const style = getComputedStyle(node)
      return [style.opacity, style.maskImage, getComputedStyle(node, '::after').backgroundImage]
    })
    const initial = await tint()
    for (const step of [1, 2]) {
      const button = page.locator('.study-bar nav button').nth(step)
      await button.click()
      await expect(button).toHaveAttribute('aria-current', 'location')
      expect(await tint()).toEqual(initial)
    }
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await wall.press('ArrowRight')
  }
  expect(photos).toEqual([])
})
