import { test, expect } from '@playwright/test'
import { build, preview } from 'vite'
import { readdir, readFile } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'

// Keep CSS viewport dimensions while reducing software WebGL fill cost.
if (process.env.CI) test.use({ deviceScaleFactor: 0.5 })

test('Pages build serves the complete courtyard and all asset bytes below /PersonalSite/', async ({ page, request }, testInfo) => {
  test.setTimeout(120000)
  const base = '/PersonalSite/'
  const outDir = testInfo.outputPath('pages')
  const config = { base, build: { outDir }, logLevel: 'error' }
  await build(config)
  const server = await preview({ ...config, preview: { host: '127.0.0.1', port: 0 } })
  try {
    const origin = 'http://127.0.0.1:' + server.httpServer.address().port
    const url = origin + base
    expect((await request.get(origin + '/assets/environments/pagoda.glb')).status()).toBe(404)
    const failures = []
    page.on('pageerror', error => failures.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400 || (response.url().startsWith('http') && !response.url().startsWith(url))) {
        failures.push(response.url())
      }
    })
    await page.goto(url)
    await expect(page.locator('#top')).toHaveAttribute('data-state', 'resting', { timeout: 30000 })
    await page.mouse.wheel(0, 40)
    await expect(page.locator('#top')).toHaveAttribute('data-state', 'playing')
    await expect(page.locator('video')).toHaveJSProperty('error', null)
    await page.keyboard.press('Escape')
    await expect(page.locator('#about')).toBeInViewport()
    const resume=page.locator('#about').getByRole('link',{name:'download my résumé'})
    await expect(resume).toHaveAttribute('href', base + 'assets/Giovanni_Peila_Resume.pdf')
    await expect(resume).toHaveAttribute('download', '')
    const pdf=await request.get(origin + await resume.getAttribute('href'))
    expect(pdf.status()).toBe(200)
    expect(pdf.headers()['content-type']).toContain('application/pdf')
    expect((await pdf.body()).subarray(0,5).toString()).toBe('%PDF-')
    await pdf.dispose()
    await page.goto(url + '?hero=webgl')
    await expect(page.locator('#top')).toHaveAttribute('data-capture-ready', 'true', { timeout: 30000 })
    expect(failures).toEqual([])

    // A 200 from a fallback HTML document must never count as a working asset.
    const assets = await readdir(resolve(outDir, 'assets'), { recursive: true, withFileTypes: true })
    for (const file of assets.filter(entry => entry.isFile())) {
      const path = resolve(file.parentPath, file.name)
      const name = relative(outDir, path).split(sep).join('/')
      const response = await request.get(url + name)
      expect(response.status(), name).toBe(200)
      expect((await response.body()).equals(await readFile(path)), name).toBe(true)
      if (name.endsWith('.mp4')) expect(response.headers()['content-type']).toContain('video/mp4')
      await response.dispose()
    }
  } finally {
    await page.close()
    await server.close()
  }
})
