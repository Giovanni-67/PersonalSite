import InkLife, { riverChapterProgress } from './InkLife'
import { useEffect, useRef } from 'react'

const base = import.meta.env.BASE_URL + 'assets/ink/'

// Follow the painted shore in native image coordinates; the animated
// skiff and its reflection use a separate, lightweight compositor layer.
const bank = [[0,.72],[.24,.72],[.25,.86],[.37,.86],[.385,.72],[.58,.71],[.72,.755],[1,.76]]
function shore(u) {
  const x=Math.max(0,Math.min(1,u))
  for(let i=1;i<bank.length;i++){
    const [x0,y0]=bank[i-1], [x1,y1]=bank[i]
    if(x<=x1)return y0+(y1-y0)*(x-x0)/(x1-x0)
  }
  return bank.at(-1)[1]
}

function coverPainting(image,width,height) {
  const scale=Math.max(width/image.naturalWidth,height/image.naturalHeight)
  const w=image.naturalWidth*scale, h=image.naturalHeight*scale
  return {x:(width-w)/2,y:height-h,w,h}
}
// Reuse the original brushwork rather than putting a vector cartoon over
// the wash. The feathered neighbouring water restores the exposed pond.
// These tiny bitmaps are prepared only once, not per animation frame.
const skiffBox = { x: 400, y: 586, w: 200, h: 126 }
function featherCrop(canvas, image, x, y) {
  const { w, h } = skiffBox
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, x, y, w, h, 0, 0, w, h)
  ctx.globalCompositeOperation = 'destination-in'
  for (const [dx, dy] of [[w, 0], [0, h]]) {
    const g = ctx.createLinearGradient(0, 0, dx, dy)
    for (const [at, alpha] of [[0, 0], [.09, 1], [.91, 1], [1, 0]]) {
      g.addColorStop(at, `rgba(0,0,0,${alpha})`)
    }
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  }
  ctx.globalCompositeOperation = 'source-over'
}
function ripple(ctx, { x, y, clearance }, age, width) {
  const radius = (10 + 190 * age) * Math.min(1, width / 800)
  const depth = Math.min(0.38, clearance / (radius + 3))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, depth)
  for (let i = 0; i < 3; i++) {
    const r = radius - i * 13
    if (r < 4) break
    ctx.globalAlpha = (1 - age) ** 1.5 * (1 - i * 0.23)
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.lineWidth = 2.8
    ctx.strokeStyle = '#3c515374'
    ctx.stroke()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = '#f3f5f2'
    ctx.stroke()
  }
  ctx.restore()
}

function LakeSurface() {
  const ref = useRef(null), motionRef = useRef(null), skiffRef = useRef(null)
  useEffect(() => {
    const canvas = ref.current,
      area = canvas.parentElement
    const ctx = canvas.getContext('2d')
    // Scale once after load or resize. Restoring from the same bitmap prevents
    // changes in resampling as the browser switches between GPU and CPU paths.
    const original = document.createElement('canvas')
    const clearWater = document.createElement('canvas')
    const motionLayer = motionRef.current, skiff = skiffRef.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let motionVisible = false
    const updateMotion = () => motionLayer.toggleAttribute('data-playing', motionVisible && !document.hidden && !motion.matches)
    const motionObserver = new IntersectionObserver(([entry]) => {
      motionVisible = entry.isIntersecting
      updateMotion()
    })
    motionObserver.observe(motionLayer)
    motion.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', updateMotion)
    const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
    let photo,
      frame,
      active = false,
      marks = [],
      width = 0,
      height = 0
    let dirty, placement,
      previous = 0
    const waterline=x=>placement.y+shore((x-placement.x)/placement.w)*placement.h
    const draw = (now) => {
      frame = 0
      if (!photo?.naturalWidth || !width || !height) return
      if (marks.length && now - previous < 15) return queue()
      previous = now
      if (!placement || original.width !== width || original.height !== height) {
        original.width = width
        original.height = height
        const background = original.getContext('2d')
        placement=coverPainting(photo,width,height)
        background.drawImage(photo,placement.x,placement.y,placement.w,placement.h)
        const {x,y,w,h}=skiffBox, scale=placement.w/photo.naturalWidth
        const sx=placement.x+x*scale,sy=placement.y+y*scale
        background.drawImage(clearWater,sx,sy,w*scale,h*scale)
        for(const [name,value] of Object.entries({
          '--boat-x': `${100*sx/width}%`, '--boat-y': `${100*sy/height}%`,
          '--boat-w': `${100*w*scale/width}%`, '--boat-h': `${100*h*scale/height}%`,
        }))motionLayer.style.setProperty(name,value)
        motionLayer.setAttribute('data-ready','')
        ctx.drawImage(original, 0, 0)
        dirty = null
      }
      if (dirty) {
        ctx.drawImage(original, ...dirty, ...dirty)
        dirty = null
      }
      if (!active || !enabled.matches) marks = []
      const ttl = 1550
      marks = marks.filter((m) => now - m.time < ttl)
      if (!marks.length) return
      const pad = 205
      const xs = marks.map((m) => m.x),
        ys = marks.map((m) => m.y)
      const x = Math.floor(Math.min(...xs)) - pad,
        y = Math.floor(Math.min(...ys)) - pad
      dirty = [x, y, Math.ceil(Math.max(...xs)) + pad - x, Math.ceil(Math.max(...ys)) + pad - y]

      ctx.save()
      ctx.beginPath()
      ctx.moveTo(0, height)
      const shoreXs=[0,...bank.map(([u])=>placement.x+u*placement.w).filter(x=>x>0&&x<width),width]
      for(const x of shoreXs)ctx.lineTo(x,waterline(x))
      ctx.lineTo(width, height)
      ctx.clip()
      for (const m of marks) ripple(ctx, m, Math.max(0, now - m.time) / ttl, width)
      ctx.restore()
      queue()
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const layout = () => {
      const scale = Math.min(1.5, devicePixelRatio, 1920 / Math.max(1, canvas.clientWidth))
      const w = Math.round(canvas.clientWidth * scale)
      const h = Math.round(canvas.clientHeight * scale)
      if (w === width && h === height) return
      width = canvas.width = w
      height = canvas.height = h
      placement=null
      marks = []
      queue()
    }
    const move = (e) => {
      if (!active || !placement || !enabled.matches || e.pointerType === 'touch') return
      const rect = canvas.getBoundingClientRect()
      const x = ((e.clientX - rect.left) * width) / rect.width,
        y = ((e.clientY - rect.top) * height) / rect.height
      const clearance = y - waterline(x)
      if (x < 0 || x > width || y < 0 || y > height || clearance <= 0) return
      const last = marks.at(-1),
        time = performance.now()
      if (last) {
        const gap = Math.hypot(x - last.x, y - last.y)
        const elapsed = time - last.time
        if (elapsed < 92 || gap < 20) return
      }
      marks.push({ x, y, time, clearance })
      const limit = 7
      if (marks.length > limit) marks.splice(0, marks.length - limit)
      queue()
    }
    const load = () => {
      if (!active) return
      const url = base + 'lake-ink-scroll.webp'
      if (photo?.getAttribute('src') === url) return
      if (photo) photo.onload = null
      marks = []
      photo = new Image()
      photo.onload = () => {
        featherCrop(skiff,photo,skiffBox.x,skiffBox.y)
        featherCrop(clearWater,photo,skiffBox.x+210,skiffBox.y)
        original.width = 0
        queue()
      }
      photo.src = url
    }
    const size = new ResizeObserver(layout)
    size.observe(canvas)
    const visible = new IntersectionObserver(
      ([entry]) => {
        active = entry.isIntersecting
        if (active) load()
        else marks = []
      },
      { rootMargin: '350px' },
    )
    visible.observe(area)
    area.addEventListener('pointermove', move)
    return () => {
      if (photo) photo.onload = null
      cancelAnimationFrame(frame)
      area.removeEventListener('pointermove', move)
      size.disconnect()
      visible.disconnect()
      motionObserver.disconnect()
      motion.removeEventListener('change',updateMotion)
      document.removeEventListener('visibilitychange',updateMotion)
    }
  }, [])
  return <>
    <canvas className="painting lake" aria-hidden="true" ref={ref} />
    <div className="painting lake lake-motion" aria-hidden="true" ref={motionRef}>
      <div className="lake-story-lane">
        <div className="lake-painted-crossing">
          <canvas className="lake-painted-skiff" ref={skiffRef}/>
          <svg className="lake-ink-boatman" viewBox="0 0 18 24">
            <g className="lake-boatman-gesture" fill="#515950">
              <path d="M3 8Q4 3 8 4Q11 6 10 9L13 15L15 19L9 19L7 15L5 21L2 21L3 15Z"/>
              <path d="M1 6Q5 1 8 2L13 5Q10 7 1 6" fill="#827461"/>
              <path className="lake-boatman-arm" d="M9 10Q13 11 14 16L17 17" fill="none" stroke="#5d6258" strokeWidth="1.6" strokeLinecap="round"/>
            </g>
          </svg>
          <span className="lake-hull-notch"/>
        </div>
        <span className="lake-falling-sword"/><span className="lake-story-splash"/>
      </div>
    </div>
  </>
}
export const Lake = () => <><LakeSurface /><InkLife scene="lake" /></>
export const InkWash = () => <><div className="painting ink" aria-hidden="true" /><InkLife scene="peaks" /></>

export function Handscroll({ index, count, select, experienceId }) {
  const start = useRef(null)
  return (
    <div
      aria-hidden="true"
      className="handscroll"
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return
        start.current = event.clientX
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerCancel={() => {
        start.current = null
      }}
      onPointerUp={(event) => {
        if (start.current === null) return
        const dx = event.clientX - start.current
        const rect = event.currentTarget.getBoundingClientRect()
        select(
          Math.abs(dx) > 25
            ? index - Math.sign(dx)
            : Math.floor((count * (event.clientX - rect.left)) / rect.width),
        )
        start.current = null
      }}
    >
      <div className="river-view">
        <div className="river" style={{ '--progress': riverChapterProgress(experienceId) }}>
          <div className="river-mist" />
          <InkLife key={experienceId} scene="river" chapter={experienceId} />
        </div>
      </div>
    </div>
  )
}
