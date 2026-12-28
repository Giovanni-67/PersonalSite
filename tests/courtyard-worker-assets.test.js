import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { mobileCourt } from '../src/components/hero/mobileCourt.js'

const source = name => readFileSync(new URL(`../src/components/hero/${name}`, import.meta.url), 'utf8')
const rel = 'https://review.invalid/private/portfolio/'
const envFile = name => new URL(`../public/assets/environments/${name}`, import.meta.url)
const expectedFiles = ['courtyard-sky.hdr', ...['timber', 'paving'].flatMap(label => ['color', 'normal', 'roughness'].map(suffix => `${label}-${suffix}.webp`))]

test('mobile worker initial transferable message carries the owning page asset base', t => {
  const sent = []
  const names = ['Worker', 'ResizeObserver', 'MutationObserver', 'IntersectionObserver', 'document', 'devicePixelRatio']
  const prior = new Map(names.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]))
  t.after(() => {
    for (const [key, descriptor] of prior) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  })
  const noop = () => {}
  class Observer { observe() {} disconnect() {} }
  const offscreen = {}
  const canvas = { clientWidth: 390, clientHeight: 844, transferControlToOffscreen: () => offscreen, replaceWith: noop, addEventListener: noop }
  const original = { cloneNode: () => canvas, replaceWith: noop }
  const setGlobal = (key, value) => Object.defineProperty(globalThis, key, { configurable: true, writable: true, value })
  setGlobal('Worker', class { postMessage(data, transfer) { sent.push({ data, transfer }) } terminate() {} })
  for (const key of ['ResizeObserver', 'MutationObserver', 'IntersectionObserver']) setGlobal(key, Observer)
  setGlobal('document', { baseURI: rel, documentElement: { dataset: { theme: 'light' } }, hidden: false, addEventListener: noop })
  setGlobal('devicePixelRatio', 2)
  const stop = mobileCourt(original, { dataset: { state: 'intro' }, addEventListener: noop }, { matches: false, addEventListener: noop }, noop, noop)
  assert.equal(sent.length, 1)
  assert.equal(sent[0].data.canvas, offscreen)
  assert.equal(sent[0].transfer[0], offscreen)
  assert.equal(sent[0].data.assetBase, rel)
  assert.equal(sent[0].data.view.width, 390)
  stop()
})

test('actual worker handler forwards page base and leaves subsequent view messages unchanged', () => {
  const self = {}, initial = [], updates = []
  const mountCourt = (...args) => { initial.push(args); return update => updates.push(update) }
  const code = source('court.worker.js').replace(/^import\s+\{\s*mountCourt\s*\}\s+from\s+'\.\/courtyard'\s*$/m, '')
  runInNewContext(code, { self, mountCourt })
  const canvas = {}, view = { width: 390, height: 844 }
  self.onmessage({ data: { canvas, view, assetBase: rel } })
  assert.equal(initial.length, 1)
  assert.equal(initial[0][0], canvas)
  assert.equal(initial[0][2].remote, view)
  assert.equal(initial[0][2].introductionOnly, true)
  assert.equal(initial[0][2].assetBase, rel)
  const refresh = { view: { width: 400 } }
  self.onmessage({ data: refresh })
  assert.equal(updates[0], refresh)
})

test('the two real courtyard loader expressions resolve all seven assets against the page, not worker location', () => {
  const court = source('courtyard.js')
  const hdr = court.match(/new HDRLoader\(assets\)\.load\((.+),texture=>\{/)[1]
  const surface = court.match(/\bconst url=(.*)$/m)[1]
  const environment = source('environmentUrl.js').trim().replace(/^export const environmentUrl = /, '').replace('import.meta.env.BASE_URL', 'base')
  const resolveCases = [
    ['/', 'https://review.invalid/'],
    ['./', 'https://review.invalid/'],
    ['./', rel],
    ['/PersonalSite/', 'https://owner.invalid/PersonalSite/'],
  ]
  for (const [base, assetBase] of resolveCases) {
    const environmentUrl = runInNewContext(environment, { base })
    const worker = new URL('assets/court.worker-123.js', assetBase)
    const candidates = [runInNewContext(hdr, { URL, environmentUrl, assetBase })]
    for (const label of ['timber', 'paving']) for (const suffix of ['color', 'normal', 'roughness']) {
      candidates.push(runInNewContext(surface, { URL, environmentUrl, assetBase, label, suffix }))
    }
    for (let i = 0; i < expectedFiles.length; i++) {
      const file = expectedFiles[i]
      assert.ok(statSync(envFile(file)).size > 0)
      const wanted = new URL(`assets/environments/${file}`, assetBase).href
      // Relative URLs are otherwise resolved by Fetch in the worker's own
      // context: reproduces the exact /assets/assets/ broken request.
      const actual = new URL(candidates[i], worker).href
      assert.equal(actual, wanted, `${base} at ${assetBase} / ${file}`)
      assert.equal(new URL(candidates[i], assetBase).href, wanted, `main-thread fallback / ${file}`)
    }
  }
  assert.match(court, /assetBase\s*=\s*document\.baseURI/, 'main-thread default is the owning document')
})
