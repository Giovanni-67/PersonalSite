export function mountName(canvas, scene) {
  const ctx = canvas.getContext('2d')
  const mask = document.createElement('canvas')
  const w = mask.width = 1800, h = mask.height = 270
  const scale = Math.min(2, Math.ceil(innerWidth * devicePixelRatio / 900) / 2)
  canvas.width = w * scale
  canvas.height = h * scale
  ctx.scale(scale,scale)
  const pen = mask.getContext('2d')
  pen.font = 'italic 252px Georgia, serif'
  pen.textAlign = 'center'
  pen.fillText('Giovanni Peila', w/2, 217, w-24)
  const ink = pen.getImageData(0,0,w,h).data
  const cellWidth=innerWidth < 680 ? 6 : 4, cellHeight=cellWidth*1.5
  const cells = []
  for(let y=0;y<h;y+=cellHeight) for(let x=0;x<w;x+=cellWidth) {
    if(ink[(y*w+x)*4+3]>95) cells.push([x,y])
  }
  const glyphs = '.:+ixtXZ%#@'
  const atlas = document.createElement('canvas')
  atlas.width = glyphs.length*32; atlas.height=48
  const brush=atlas.getContext('2d')
  brush.fillStyle='white'; brush.font='bold 42px monospace'
  for(let i=0;i<glyphs.length;i++) brush.fillText(glyphs[i],i*32,37)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let points=[],previous,visible=true,frame=0,last=0,shade
  function move(e){
    if(motion.matches || e.buttons)return
    const r=canvas.getBoundingClientRect(), stamp=performance.now()
    const x=(e.clientX-r.left)*w/r.width,y=(e.clientY-r.top)*h/r.height
    const speed=previous?Math.hypot(x-previous.x,y-previous.y)/Math.max(8,stamp-previous.stamp):0
    previous={x,y,stamp}
    if(x<0||x>w||y< -40||y>h+40)return
    points.push({x,y,stamp,power:Math.min(1,.35+speed*.22)})
    points=points.slice(-12)
    schedule()
  }
  function draw(now){
    frame=0
    if(!visible||document.hidden)return
    if(!last || now-last>33 || motion.matches || !points.length){
      last=now
      const light=document.documentElement.dataset.theme==='light'
      const target=light?20:249
      shade=shade===undefined||motion.matches?target:shade+(target-shade)*.26
      points=motion.matches?[]:points.filter(p=>now-p.stamp<650)
      ctx.clearRect(0,0,w,h)
      // Retain a faint continuous ink stroke under the small ASCII glyphs.
      ctx.globalAlpha=innerWidth < 680 ? .44 : .22
      ctx.drawImage(mask,0,0)
      for(const [x,y] of cells){
        let intensity=0
        for(const p of points){
          const dx=x-p.x,dy=y-p.y
          intensity=Math.max(intensity,Math.max(0,1-(dx*dx+dy*dy)/7200)*p.power*(1-(now-p.stamp)/650))
        }
        const wave=.5+.5*Math.sin(x*.012+y*.066+(points.length?now*.00052:0))
        const level=Math.min(10,Math.floor(4+wave*4+intensity*(3+2*Math.sin(x*.13+now*.021))))
        ctx.globalAlpha=.85+.10*wave+.05*intensity
        ctx.drawImage(atlas,level*32,0,32,48,x,y,cellWidth*(innerWidth<900?1:1.46),cellHeight*(innerWidth<900?1:1.31))
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-in'
      ctx.fillStyle='rgb('+Array(3).fill(Math.round(shade)).join(',')+')'
      ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation='source-over'
    }
    if (!motion.matches && (points.length || Math.abs(shade - (document.documentElement.dataset.theme==='light'?20:249)) > .5)) schedule()
  }
  function schedule(){if(!frame && visible && !document.hidden)frame=requestAnimationFrame(draw)}
  const observer=new IntersectionObserver(([e])=>{if(visible!==e.isIntersecting){visible=e.isIntersecting;schedule()}})
  observer.observe(scene)
  const theme=new MutationObserver(schedule)
  theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  scene.addEventListener('pointermove',move)
  motion.addEventListener('change',schedule)
  document.addEventListener('visibilitychange',schedule)
  schedule()
  return ()=>{cancelAnimationFrame(frame);observer.disconnect();theme.disconnect();scene.removeEventListener('pointermove',move);motion.removeEventListener('change',schedule);document.removeEventListener('visibilitychange',schedule)}
}
