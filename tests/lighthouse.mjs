import { execFile, execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { promisify } from 'node:util'

import { chromium } from 'playwright'
import { preview } from 'vite'

const cli = createRequire(import.meta.url).resolve('@lhci/cli/src/cli.js')
// Reuse the same headless Chromium installed for the browser tests.
const browser = await chromium.launchServer()
const chromePath = browser.process().spawnfile
await browser.close()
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
