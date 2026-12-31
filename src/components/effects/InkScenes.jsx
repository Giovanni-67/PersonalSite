import InkLife, { riverChapterProgress } from './InkLife'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const base = import.meta.env.BASE_URL + 'assets/ink/'

// Follow the painted shore in native image coordinates.
// The painted skiff is removed below; keep the waterline continuous through its former footprint.
const bank = [[0,.72],[.385,.72],[.58,.71],[.72,.755],[1,.76]]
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
// Keep the new wash but remove its baked-in skiff: the original animated
// boat occupies the lake instead. This feathered water plate is prepared
// once and never redrawn per animation frame.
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
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current,
      area = canvas.parentElement
    const ctx = canvas.getContext('2d')
    // Scale once after load or resize. Restoring from the same bitmap prevents
    // changes in resampling as the browser switches between GPU and CPU paths.
    const original = document.createElement('canvas')
    const clearWater = document.createElement('canvas')
    const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
    let photo,
      frame,
      active = false,
      lost = false,
      marks = [],
      width = 0,
      height = 0
    let dirty, placement,
      previous = 0
    const waterline=x=>placement.y+shore((x-placement.x)/placement.w)*placement.h
    const draw = (now) => {
      frame = 0
      if (lost || ctx.isContextLost?.() || !photo?.naturalWidth || !width || !height) return
      if (marks.length && now - previous < 15) return queue()
      previous = now
      if (!placement || original.width !== width || original.height !== height) {
        original.width = width
        original.height = height
        const background = original.getContext('2d')
        // Rebuild the water patch too: a suspended browser can reclaim either bitmap.
        featherCrop(clearWater,photo,skiffBox.x+210,skiffBox.y)
        placement=coverPainting(photo,width,height)
        background.drawImage(photo,placement.x,placement.y,placement.w,placement.h)
        const {x,y,w,h}=skiffBox, scale=placement.w/photo.naturalWidth
        const sx=placement.x+x*scale,sy=placement.y+y*scale
        background.drawImage(clearWater,sx,sy,w*scale,h*scale)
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
      if (!lost && !frame) frame = requestAnimationFrame(draw)
    }
    // History restoration or a reclaimed backing store need a full repaint;
    // an ordinary ripple restores only its dirty rectangle.
    const invalidate = () => {
      cancelAnimationFrame(frame)
      frame = 0
      placement = null
      marks = []
      dirty = null
      previous = 0
      queue()
    }
    const contextLost = () => {
      lost = true
      invalidate()
    }
    const contextRestored = () => {
      lost = false
      invalidate()
    }
    const visibilityChanged = () => {
      if (document.visibilityState === 'visible') invalidate()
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
        invalidate()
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
    window.addEventListener('pageshow', invalidate)
    document.addEventListener('visibilitychange', visibilityChanged)
    canvas.addEventListener('contextlost', contextLost)
    canvas.addEventListener('contextrestored', contextRestored)
    return () => {
      if (photo) photo.onload = null
      cancelAnimationFrame(frame)
      area.removeEventListener('pointermove', move)
      window.removeEventListener('pageshow', invalidate)
      document.removeEventListener('visibilitychange', visibilityChanged)
      canvas.removeEventListener('contextlost', contextLost)
      canvas.removeEventListener('contextrestored', contextRestored)
      size.disconnect()
      visible.disconnect()
    }
  }, [])
  return <canvas className="painting lake" aria-hidden="true" ref={ref} />
}
export const Lake = () => <><LakeSurface /><InkLife scene="lake" /></>
export const InkWash = () => <><div className="painting ink" aria-hidden="true" /><InkLife scene="peaks" /></>

// Retain the actual painted scene and its cameo until the directional
// transition finishes; when interrupted, continue from its rendered pose.
function RiverTransition({ experienceId, direction }) {
  const [scene, setScene] = useState(() => ({ active: experienceId, layers: [experienceId] }))
  const nodes = useRef(new Map())
  const serial = useRef(0)
  const animations = useRef(new Map())
  if (scene.active !== experienceId) {
    setScene({ active: experienceId, layers: scene.layers.includes(experienceId) ? scene.layers : [...scene.layers, experienceId] })
  }
  useLayoutEffect(() => {
    const turn = ++serial.current
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const layers = [...nodes.current.entries()]
    const hadScene = layers.some(([,el]) => el.dataset.rendered === 'true')
    function settle() {
      for (const [id,el] of layers) {
        animations.current.get(id)?.cancel()
        animations.current.delete(id)
        el.style.translate = '0px'
        el.style.opacity = id === experienceId ? '1' : '0'
        el.dataset.rendered = 'true'
      }
      setScene(current => current.active === experienceId && current.layers.length > 1
        ? {active: experienceId, layers: [experienceId]} : current)
    }
    if (!hadScene || !direction || reduce.matches) {
      settle()
      return
    }
    const shift = Math.min(180, Math.max(56, innerWidth * .18)) * direction
    // Read every layer before cancelling any animation, so fast reversals
    // preserve the frame the visitor was actually looking at.
    const snapshots = layers.map(([id,el]) => {
      const css = getComputedStyle(el)
      const initialized = el.dataset.rendered === 'true'
      return {id,el,x:initialized ? (parseFloat(css.translate) || 0) : -shift,
        opacity:initialized ? Number(css.opacity) : 0}
    })
    const waits = []
    for (const {id,el,x,opacity} of snapshots) {
      animations.current.get(id)?.cancel()
      el.dataset.rendered = 'true'
      const active = id === experienceId
      const endX = active ? 0 : x + shift
      const endOpacity = active ? 1 : 0
      el.style.translate = endX + 'px'
      el.style.opacity = String(endOpacity)
      const animation = el.animate([
        {translate: x + 'px', opacity},
        {translate: endX + 'px', opacity: endOpacity}
      ], {duration: 1050, easing: 'cubic-bezier(.22,.62,.22,1)'})
      animations.current.set(id,animation)
      waits.push(animation.finished)
    }
    Promise.allSettled(waits).then(() => {
      if (turn !== serial.current) return
      animations.current.clear()
      setScene(current => current.active === experienceId
        ? {active: experienceId, layers:[experienceId]} : current)
    })
    const motionChanged = () => { if (reduce.matches) {++serial.current;settle()} }
    reduce.addEventListener('change',motionChanged)
    return () => reduce.removeEventListener('change',motionChanged)
  }, [experienceId, direction])
  return <div className="river-view" style={{'--direction':direction}}>
    {scene.layers.map(id => <div key={id} ref={el => { if(el) nodes.current.set(id,el); else nodes.current.delete(id) }}
      className={id===experienceId?'river':'river-bank'}
      data-chapter={id} style={{'--progress':riverChapterProgress(id)}}>
      <div className="river-mist" />
      <InkLife scene="river" chapter={id} />
    </div>)}
  </div>
}

export function Handscroll({ index, count, select, experienceId, direction }) {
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
      <RiverTransition experienceId={experienceId} direction={direction} />
    </div>
  )
}
