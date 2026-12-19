const { chromium } = require('playwright')
const fs = require('fs'), path = require('path')
const { spawnSync } = require('child_process')
const quick = process.argv.includes('--quick')
const root = path.resolve('.local/camera-continuity')
fs.mkdirSync(root, {recursive:true})
;(async()=>{
 const browser = await chromium.launch({channel:'chrome', args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 try {
  for (const theme of quick ? ['dark'] : ['dark','light']) for (const format of quick ? ['desktop'] : ['desktop','portrait']) {
   const label = `${theme}-${format}`, dir = path.join(root,label)
   fs.mkdirSync(dir,{recursive:true})
   const context = await browser.newContext({viewport:format==='desktop'?{width:2560,height:1536}:{width:1080,height:1920},deviceScaleFactor:1})
   await context.addInitScript(theme=>localStorage.setItem('portfolio-theme-choice',theme),theme)
   const page = await context.newPage()
   await page.goto('http://127.0.0.1:4180/?hero=webgl')
   await page.waitForFunction(()=>document.querySelector('#top')?.dataset.captureReady==='true',null,{timeout:90000})
   await page.addStyleTag({content:'*{visibility:hidden!important}.terrain-view{visibility:visible!important;opacity:1!important}.courtyard{opacity:1!important}'})
   const cameras=[]
   for(const i of quick ? [0,450,540,610,660,690,710] : Array.from({length:745},(_,i)=>i)) {
    const seconds=6.5+i/60
    await page.evaluate(seconds=>document.querySelector('#top').dispatchEvent(new CustomEvent('cinematic-capture',{detail:{seconds}})),seconds)
    await page.waitForFunction(seconds=>document.querySelector('#top').dataset.captured===seconds.toFixed(6),seconds)
    await page.locator('.terrain-view').screenshot({path:path.join(dir,`${String(i).padStart(5,'0')}.png`),animations:'disabled'})
    cameras.push({seconds,camera:await page.locator('#top').getAttribute('data-camera')})
    if(i%120===0)console.log(label,i)
   }
   fs.writeFileSync(path.join(dir,'camera.json'),JSON.stringify(cameras,null,2))
   await context.close()
   if(!quick){
    const output=path.resolve(`public/assets/environments/encounter-${label}.mp4`)
    const result=spawnSync('ffmpeg',['-y','-loglevel','error','-framerate','60','-i',path.join(dir,'%05d.png'),'-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',output],{encoding:'utf8'})
    if(result.status!==0)throw Error(result.stderr)
    console.log(label,'encoded',fs.statSync(output).size)
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
