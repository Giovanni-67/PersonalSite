import { useEffect, useRef } from 'react'

const asset = name => import.meta.env.BASE_URL + 'assets/signature/' + name + '.png'
const width = 559, height = 342

// Red stores the first recorded frame containing ink. Green is the actual ink
// coverage in the higher-resolution photograph, registered to the recording.
export default function Signature({ animated = false }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!animated) return
    const canvas = ref.current, context = canvas.getContext('2d')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const image = new Image()
    let cancelled = false, frame = 0
    function finish() {
      cancelAnimationFrame(frame)
      canvas.parentElement?.removeAttribute('data-writing')
    }
    image.onload = () => {
      if (cancelled || motion.matches) return
      const layer = document.createElement('canvas')
      layer.width = width; layer.height = height
      const ink = layer.getContext('2d')
      ink.drawImage(image, 0, 0)
      const source = ink.getImageData(0, 0, width, height).data
      const surface = ink.createImageData(width, height)
      const schedule = Array.from({ length: 256 }, () => [])
      for (let i = 0; i < source.length; i += 4) {
        if (source[i+1]) schedule[source[i]].push(i)
      }
      const start = schedule.findIndex(bucket => bucket.length)
      const end = schedule.findLastIndex(bucket => bucket.length)
      const born = performance.now(), particles = []
      let previous = start - 1, lastTip
      canvas.parentElement.dataset.writing = 'true'
      function paint(now) {
        const current = Math.min(end, start + Math.floor((now - born) * .06))
        const theme = document.documentElement.dataset.theme
        const color = theme === 'jade' ? '#ffe2a0' : theme === 'chrome' ? '#e4eeff' : '#a7e5ff'
        for (let t = previous+1; t <= current; t++) {
          let farthest = -1, tip
          for (const i of schedule[t]) {
            surface.data[i] = surface.data[i+1] = surface.data[i+2] = 255
            surface.data[i+3] = source[i+1]
            const x = (i/4)%width, y = Math.floor(i/4/width)
            const d = lastTip ? Math.hypot(x-lastTip.x,y-lastTip.y) : 0
            if (d > farthest) { farthest=d; tip={x,y} }
          }
          if (tip) {
            lastTip=tip
            for(let j=0;j<2;j++)particles.push({...tip,born:now, vx:(Math.random()-.5)*29, vy:-6-Math.random()*18,r:.35+Math.random()*.7})
          }
        }
        if (current !== previous) ink.putImageData(surface,0,0)
        previous=current
        context.clearRect(0,0,width,height)
        context.drawImage(layer,0,0)
        context.globalCompositeOperation='source-in'
        context.fillStyle=getComputedStyle(canvas).color
        context.fillRect(0,0,width,height)
        context.globalCompositeOperation='source-over'
        context.fillStyle=color
        for(let i=particles.length-1;i>=0;i--){
          const p=particles[i], age=(now-p.born)/1000
          if(age>.52){particles.splice(i,1);continue}
          context.globalAlpha=.7*(1-age/.52)
          context.beginPath();context.arc(p.x+age*p.vx,p.y+age*p.vy,p.r,0,Math.PI*2);context.fill()
        }
        context.globalAlpha=1
        if (current<end || particles.length) frame=requestAnimationFrame(paint)
        else finish()
      }
      paint(born)
    }
    image.src = asset('timing')
    const onMotion = () => { if (motion.matches) finish() }
    motion.addEventListener('change',onMotion)
    return () => { cancelled=true;finish();motion.removeEventListener('change',onMotion) }
  }, [animated])
  return <div aria-hidden="true" className="signature" style={{'--ink-mask':`url("${asset('ink')}")`}}>
    <span className="signature-ink" />
    {animated && <canvas ref={ref} width={width} height={height} />}
  </div>
}
