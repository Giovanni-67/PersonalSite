import { useEffect, useRef } from 'react'

function drawLetterpress(canvas) {
  const mask = document.createElement('canvas')
  const width = 1800, height = 300
  mask.width = canvas.width = width
  mask.height = canvas.height = height
  const pen = mask.getContext('2d')
  const ctx = canvas.getContext('2d')
  pen.font = 'italic 244px Georgia,serif'
  pen.textAlign = 'center'
  pen.fillText('Giovanni Peila', width/2, 222, width-32)
  const ink = pen.getImageData(0,0,width,height).data
  const cells = []
  for (let y=2;y<height;y+=5) for(let x=2;x<width;x+=4) {
    if(ink[(y*width+x)*4+3]>90) cells.push({x,y,seed:Math.sin(x*2.23+y*1.17)*.5+.5})
  }
  const letters = '+txXZ%#@M'
  function paint() {
    if(document.hidden || canvas.getBoundingClientRect().bottom<0)return
    const t=matchMedia('(prefers-reduced-motion: reduce)').matches?0:performance.now()*.00045
    ctx.clearRect(0,0,width,height)
    ctx.font='bold 7px monospace'
    ctx.fillStyle=document.documentElement.dataset.theme==='light'?'#141414':'#fff'
    for(const {x,y,seed} of cells){
      const wave=.5+.5*Math.sin(x*.007+y*.035+t)
      ctx.globalAlpha=.76+.24*(wave*.8+seed*.2)
      ctx.fillText(letters[Math.floor((wave*.32+seed*.67)*letters.length)],x,y+3)
    }
  }
  paint()
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let timer=0, visible=true
  function schedule(){
    clearInterval(timer)
    if(visible && !document.hidden){
      paint()
      if(!motion.matches)timer=setInterval(paint,150)
    }
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()})
  observer.observe(canvas)
  const theme=new MutationObserver(schedule)
  theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  motion.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule)
  return ()=>{clearInterval(timer);observer.disconnect();theme.disconnect();motion.removeEventListener('change',schedule);document.removeEventListener('visibilitychange',schedule)}
}

export default function Hero() {
  const terrain=useRef(null), name=useRef(null)
  useEffect(()=>{
    let disposed=false, stop
    const stopText=drawLetterpress(name.current)
    import('../effects/landscape').then(({mountLandscape})=>{
      if(!disposed) stop=mountLandscape(terrain.current)
    }).catch(()=>terrain.current?.classList.add('terrain-unavailable'))
    return ()=>{disposed=true;stop?.();stopText()}
  },[])
  return <section className="landscape" id="top" aria-labelledby="landscape-name">
    <canvas className="terrain-view" ref={terrain} aria-hidden="true"/>
    <h1 id="landscape-name"><span className="sr-only">Giovanni Peila</span><canvas ref={name} aria-hidden="true"/></h1>
  </section>
}
