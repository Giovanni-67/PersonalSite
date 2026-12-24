import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const head = readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<head>([\s\S]*?)<\/head>/i)?.[1]
const homepage = 'https://giovanni-67.github.io/PersonalSite/'
const browserTitle = head?.match(/<title>([\s\S]*?)<\/title>/i)?.[1].trim()

function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(match => [match[1], match[2]]))
}

function oneTag(tagName, key, value) {
  const tags = [...head.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'gi'))].map(match => attributes(match[0]))
  const matches = tags.filter(tag => tag[key] === value)
  assert.equal(matches.length, 1, `Expected exactly one ${tagName} with ${key}="${value}"`)
  return matches[0]
}

function meta(key, value) {
  const content = oneTag('meta', key, value).content
  assert.ok(content?.trim(), `Missing content for ${value}`)
  return content
}

function jpegSize(bytes) {
  assert.equal(bytes.readUInt16BE(0), 0xffd8, 'Social card must be a JPEG')
  for (let offset = 2; offset < bytes.length;) {
    assert.equal(bytes[offset++], 0xff, 'Invalid JPEG marker')
    while (bytes[offset] === 0xff) offset++
    const marker = bytes[offset++]
    if (marker === 0xd9 || marker === 0xda) break
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue
    const length = bytes.readUInt16BE(offset)
    assert.ok(length >= 2 && offset + length <= bytes.length, 'Invalid JPEG segment length')
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return { width: bytes.readUInt16BE(offset + 5), height: bytes.readUInt16BE(offset + 3) }
    }
    offset += length
  }
  assert.fail('JPEG dimensions not found')
}

test('static social metadata is consistent, absolute, and references a real 1200x630 JPEG', () => {
  assert.ok(head && browserTitle, 'Missing document head or title')
  const description = meta('name', 'description')
  assert.equal(meta('property', 'og:title'), browserTitle)
  assert.equal(meta('name', 'twitter:title'), browserTitle)
  assert.equal(meta('property', 'og:description'), description)
  assert.equal(meta('name', 'twitter:description'), description)
  assert.equal(meta('property', 'og:type'), 'website')
  assert.equal(meta('property', 'og:url'), homepage)
  assert.equal(oneTag('link', 'rel', 'canonical').href, homepage)
  assert.equal(meta('name', 'twitter:card'), 'summary_large_image')

  const image = new URL(meta('property', 'og:image'))
  const site = new URL(homepage)
  assert.equal(image.origin, site.origin)
  assert.ok(image.pathname.startsWith(site.pathname + 'assets/branding/'))
  assert.equal(image.search, '')
  assert.equal(image.hash, '')
  assert.equal(meta('name', 'twitter:image'), image.href)
  assert.notEqual(image.pathname, site.pathname + 'assets/branding/portfolio-preview.jpg')
  assert.equal(meta('name', 'twitter:image:alt'), meta('property', 'og:image:alt'))
  assert.equal(meta('property', 'og:image:type'), 'image/jpeg')
  const bytes = readFileSync(new URL('../public/' + image.pathname.slice(site.pathname.length), import.meta.url))
  assert.deepEqual(jpegSize(bytes), { width: 1200, height: 630 })
  assert.equal(meta('property', 'og:image:width'), '1200')
  assert.equal(meta('property', 'og:image:height'), '630')

  const icon = oneTag('link', 'rel', 'icon')
  assert.equal(icon.type, 'image/svg+xml')
  assert.equal(icon.sizes, 'any')
  assert.match(icon.href, /^\/assets\/branding\/[^/]+\.svg$/)
  assert.match(readFileSync(new URL('../public' + icon.href, import.meta.url), 'utf8'), /<svg\b/)
})