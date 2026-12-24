// Deterministic 60 fps frames, independent of capture machine rendering speed.
// Run against the local Vite server after baking and installing wukong.glb.
const {chromium}=require('playwright')
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 try{
  await Promise.all(['dark','light'].flatMap(theme=>['desktop','portrait'].map(async format=>{
   const label=theme+'-'+format,dir=path.resolve('.local/strike-refinement',label)
   fs.mkdirSync(dir,{recursive:true})
   const context=await browser.newContext({viewport:format==='desktop'?{width:1280,height:768}:{width:720,height:1280},deviceScaleFactor:1})
   await context.addInitScript(theme=>localStorage.setItem('portfolio-theme-choice',theme),theme)
   const page=await context.newPage()
   page.on('pageerror',error=>{throw error})
   await page.goto('http://127.0.0.1:4180/?hero=webgl',{waitUntil:'domcontentloaded'})
   await page.waitForFunction(()=>document.querySelector('.courtyard-scroll')?.dataset.captureReady==='true',null,{timeout:90000})
   await page.addStyleTag({content:'*{visibility:hidden!important}.terrain-view{visibility:visible!important;opacity:1!important}.courtyard{opacity:1!important}'})
   for(let i=0;i<=624;i++){
    const seconds=6.5+i/60
    await page.evaluate(seconds=>document.querySelector('.courtyard-scroll').dispatchEvent(new CustomEvent('cinematic-capture',{detail:{seconds}})),seconds)
    await page.waitForFunction(seconds=>document.querySelector('.courtyard-scroll').dataset.captured===seconds.toFixed(6),seconds)
    await page.locator('.terrain-view').screenshot({path:path.join(dir,String(i).padStart(5,'0')+'.png'),animations:'disabled'})
    if(i%120===0)console.log(label,i)
   }
   await context.close()
   execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','60','-i',path.join(dir,'%05d.png'),'-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',path.resolve('public/assets/environments/encounter-'+label+'.mp4')])
   console.log(label,'encoded')
  })))
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
