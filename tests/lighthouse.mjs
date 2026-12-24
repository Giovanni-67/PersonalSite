import { execFile, execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { promisify } from 'node:util'

import { chromium } from 'playwright'
import { preview } from 'vite'

const cli = createRequire(import.meta.url).resolve('@lhci/cli/src/cli.js')
// Local runs can reuse Playwright. Hosted Linux uses its sandboxed system Chrome.
async function playwrightChrome() {
  const browser = await chromium.launchServer()
  const executable = browser.process().spawnfile
  await browser.close()
  return executable
}
const chromePath = process.env.CHROME_PATH || await playwrightChrome()
const server = await preview({
  base: '/PersonalSite/',
  preview: { host: '127.0.0.1', port: 4180, strictPort: true },
})
try {
  const result = await promisify(execFile)(process.execPath, [cli, 'collect'], {
    env: { ...process.env, CHROME_PATH: chromePath },
  })
  console.log(result.stdout)
} catch (error) {
  console.error(error.stdout, error.stderr)
  throw error
} finally {
  await server.close()
}
execFileSync(process.execPath, [cli, 'assert'], { stdio: 'inherit' })
