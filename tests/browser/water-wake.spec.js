import { mountContours } from './contour-fixture'
import {test,expect} from '@playwright/test'
for(const light of [false,true])test(`ripples travel outward and settle ${light?'light':'dark'}`,async({page})=>{
 await page.goto('/#about');await page.emulateMedia({reducedMotion:'reduce'})
 const result=await page.evaluate(async light=>{
  const {createContourRenderer,wakeCount}=await import('/src/components/effects/contourRenderer.js')
  const c=document.createElement('canvas'),copy=document.createElement('canvas');copy.width=copy.height=640
  const ctx=copy.getContext('2d',{willReadFrequently:true}),renderer=createContourRenderer(c)
  const empty=new Float32Array(wakeCount*4),wake=empty.slice();wake.set([320,320,0,1])
  function pixels(time,w){renderer.draw(640,640,1,time,light,new Float32Array(2),w);ctx.drawImage(c,0,0);return ctx.getImageData(0,0,640,640).data}
  function radius(time){const base=pixels(time,empty),wave=pixels(time,wake);let total=0,weighted=0;for(let i=0;i<base.length;i+=4){const d=Math.abs(base[i]-wave[i]);total+=d;weighted+=d*Math.hypot((i/4)%640-320,Math.floor(i/4/640)-320)}return {total,radius:weighted/Math.max(total,1)}}
  const early=radius(.15),later=radius(.7),settled=radius(3)
  renderer.dispose();return{early,later,settled}
 },light)
 expect(result.early.total).toBeGreaterThan(0);expect(result.later.radius).toBeGreaterThan(result.early.radius+30);expect(result.settled.total).toBe(0)
})

test('desktop movement emits wakes, mobile stays passive',async({page})=>{
 await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,options){const gl=get.call(this,type,options);if(type==='webgl2'&&gl&&options?.depth===false&&options?.alpha===false){const locate=gl.getUniformLocation.bind(gl),locations=new Map();gl.getUniformLocation=(p,n)=>{const l=locate(p,n);locations.set(l,n);return l};const set=gl.uniform4fv.bind(gl);gl.uniform4fv=(l,v)=>{if(locations.get(l)==='uWake[0]')window.rippleWakes=Array.from(v);return set(l,v)}}return gl}})
 await page.goto('/#about');await mountContours(page);await expect(page.locator('.contour-background').first()).toHaveAttribute('data-contour-ready','true')
 // Keep consecutive moves inside the 120 ms wake window even on software WebGL.
 await page.evaluate(async () => {
   for (let x=200;x<700;x+=30) {
     document.elementFromPoint(x,500).dispatchEvent(new PointerEvent('pointermove',
       {bubbles:true,isPrimary:true,pointerType:'mouse',clientX:x,clientY:500}))
     await new Promise(resolve => setTimeout(resolve, 5))
   }
 })
 await expect.poll(()=>page.evaluate(()=>window.rippleWakes?.some((v,i)=>i%4===3&&v>0))).toBe(true)
 await page.screenshot({path:'.local/water-wake.png'})
 await page.setViewportSize({width:390,height:844});await page.reload();await mountContours(page)
 await page.mouse.move(50,450);await page.mouse.move(300,500,{steps:20})
 await expect.poll(()=>page.evaluate(()=>window.rippleWakes?.every((v,i)=>i%4!==3||v===0))).toBe(true)
})
