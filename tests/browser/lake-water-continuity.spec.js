import { test, expect } from '@playwright/test'

// Measure the painted lake's native 1600×800 coordinates after cover cropping.
// This deliberately exercises the real pointer and the resulting canvas pixels.
async function prepareLake(page, viewport, theme, reducedMotion = 'no-preference') {
  await page.setViewportSize(viewport)
  await page.emulateMedia({ colorScheme: theme, reducedMotion })
  await page.addInitScript(value => localStorage.setItem('portfolio-theme-choice', value), theme)
  await page.goto('/#contact')
  const lake = page.locator('canvas.lake')
  await lake.evaluate(el => el.scrollIntoView({ block: 'end', behavior: 'instant' }))
  await expect.poll(() => lake.evaluate(el => el.getContext('2d').getImageData(el.width/2, el.height/2, 1, 1).data[3])).toBe(255)
  const position = async (u, v) => lake.evaluate((el, [u, v]) => {
    const r = el.getBoundingClientRect(), w = el.width, h = el.height
    const scale = Math.max(w / 1600, h / 800)
    const px = (w - 1600 * scale) / 2 + u * 1600 * scale
    const py = h - 800 * scale + v * 800 * scale
    return { x: r.left + px / w * r.width, y: r.top + py / h * r.height }
  }, [u,v])
  const move = async (u,v) => {const {x,y} = await position(u,v); await page.mouse.move(x,y)}
  const reset = async () => {
    await page.mouse.move(5, 5)
    // Existing marks expire after 1550ms; capture a settled backing bitmap.
    await page.waitForTimeout(1700)
    await lake.evaluate(el => { window.__lakeReference = el.getContext('2d').getImageData(0,0,el.width,el.height).data })
  }
  const changed = (u0,v0,u1,v1) => lake.evaluate((el,[u0,v0,u1,v1]) => {
    const {width:w,height:h} = el, s = Math.max(w / 1600,h / 800), ox = (w-1600*s)/2, oy = h-800*s
    const x0=Math.max(0,Math.floor(ox+u0*1600*s)), x1=Math.min(w,Math.ceil(ox+u1*1600*s))
    const y0=Math.max(0,Math.floor(oy+v0*800*s)), y1=Math.min(h,Math.ceil(oy+v1*800*s))
    const actual=el.getContext('2d').getImageData(x0,y0,x1-x0,y1-y0).data
    const reference=window.__lakeReference
    let count=0
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
      const a=((y-y0)*(x1-x0)+x-x0)*4,b=(y*w+x)*4
      if(actual[a]!==reference[b]||actual[a+1]!==reference[b+1]||actual[a+2]!==reference[b+2]||actual[a+3]!==reference[b+3])count++
    }
    return count
  },[u0,v0,u1,v1])
  return {lake,move,reset,changed}
}

for (const viewport of [{width:2048,height:1000},{width:1280,height:900}]) for (const theme of ['light','dark']) {
  test(`lake ripples cross the former skiff cutout at ${viewport.width} ${theme}`,async ({page},testInfo) => {
    const {move,reset,changed} = await prepareLake(page,viewport,theme)
    // Control: empty water either side of the original painted skiff responds.
    for(const u of [.20,.41]) {
      await reset(); await move(u,.80)
      await expect.poll(()=>changed(u-.025,.77,u+.025,.83),{timeout:1000}).toBeGreaterThan(10)
    }
    // The crop is open water now; pointer directly inside must generate a ring.
    await reset(); await move(.30,.80)
    await expect.poll(()=>changed(.275,.77,.325,.83),{timeout:1000}).toBeGreaterThan(10)
    await testInfo.attach('ripple-in-cleared-water',{body:await page.screenshot(),contentType:'image/png'})
    // Existing rings from outside must also cross the previous vertical clip edge.
    await reset(); await move(.23,.80)
    await expect.poll(()=>changed(.255,.765,.30,.835),{timeout:1200}).toBeGreaterThan(10)
    await reset(); await move(.40,.80)
    await expect.poll(()=>changed(.335,.765,.37,.835),{timeout:1200}).toBeGreaterThan(10)
    // Painted bank is still protected, including the rocky near bank on the right.
    await reset(); await move(.85,.65); await page.waitForTimeout(350)
    expect(await changed(.76,.59,.94,.76)).toBe(0)
    // Settle rather than leaving trails baked into the background.
    await reset(); await move(.30,.80)
    await expect.poll(()=>changed(.275,.77,.325,.83),{timeout:1000}).toBeGreaterThan(10)
    await page.mouse.move(5,5)
    await expect.poll(()=>changed(.17,.74,.47,.94),{timeout:2500}).toBe(0)
  })
}

test('reduced motion keeps the restored water passive',async ({page})=>{
  const {move,reset,changed} = await prepareLake(page,{width:2048,height:1000},'light','reduce')
  await reset(); await move(.30,.80); await page.waitForTimeout(350)
  expect(await changed(.25,.75,.35,.85)).toBe(0)
})
