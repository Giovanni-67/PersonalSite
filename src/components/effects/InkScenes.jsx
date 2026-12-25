import InkLife, { riverChapterProgress } from './InkLife'
import { useEffect, useRef } from 'react'

const base = import.meta.env.BASE_URL + 'assets/ink/'

// Waterline in image coordinates, including the rocky near bank.
function shore(x, night) {
  if (night) return x < 0.78 ? 0.695 : 0.706
  return 0.727 + 0.067 * Math.min(1, Math.max(0, (x - 0.63) / 0.09))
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
    ctx.lineWidth = 4
    ctx.strokeStyle = '#1721269a'
    ctx.stroke()
    ctx.lineWidth = 1.9
    ctx.strokeStyle = '#fff4d6'
    ctx.stroke()
  }
  ctx.restore()
}

// Clear a narrow lane for the moving skiff on the daytime lake. Blend
// neighbouring strips of mist and water at the same height as the old wake.
function openWater(ctx, image, width, height) {
  const lane = document.createElement('canvas')
  lane.width = Math.ceil(width * .12)
  lane.height = Math.ceil(height * .15)
  const x = Math.floor(width * .334), y = Math.floor(height * .67)
  const pen = lane.getContext('2d')
  pen.drawImage(image, -x + lane.width, -y)
  const fade = (vertical, stops) => {
    const g = pen.createLinearGradient(0, 0, vertical ? 0 : lane.width, vertical ? lane.height : 0)
    for (const [at, color] of stops) g.addColorStop(at, color)
    pen.fillStyle = g
    pen.fillRect(0, 0, lane.width, lane.height)
  }
  pen.globalCompositeOperation = 'destination-out'
  fade(false, [[0, 'transparent'], [1, 'black']])
  pen.globalCompositeOperation = 'destination-over'
  pen.drawImage(image, -x - lane.width, -y)
  pen.globalCompositeOperation = 'destination-in'
  const feather = [[0,'transparent'], [.15,'black'], [.85,'black'], [1,'transparent']]
  fade(false, feather)
  fade(true, feather)
  ctx.drawImage(lane, x, y)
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
    const enabled = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
    let photo,
      frame,
      active = false,
      marks = [],
      width = 0,
      height = 0
    let dirty,
      previous = 0
    const draw = (now) => {
      frame = 0
      if (!photo?.naturalWidth || !width || !height) return
      if (marks.length && now - previous < 15) return queue()
      previous = now
      const night = document.documentElement.dataset.theme === 'dark'
      if (original.width !== width || original.height !== height) {
        original.width = width
        original.height = height
        const background = original.getContext('2d')
        background.drawImage(photo, 0, 0, width, height)
        if (!night) openWater(background, original, width, height)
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
      for (const u of [0, 0.63, 0.72, 0.779, 0.78, 1])
        ctx.lineTo(u * width, shore(u, night) * height)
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
      marks = []
      queue()
    }
    const move = (e) => {
      if (!active || !enabled.matches || e.pointerType === 'touch') return
      const rect = canvas.getBoundingClientRect()
      const x = ((e.clientX - rect.left) * width) / rect.width,
        y = ((e.clientY - rect.top) * height) / rect.height
      const clearance = y - height * shore(x / width, document.documentElement.dataset.theme === 'dark')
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
      const url = base + 'lake-' + document.documentElement.dataset.theme + '.webp'
      if (photo?.getAttribute('src') === url) return
      if (photo) photo.onload = null
      marks = []
      photo = new Image()
      photo.onload = () => {
        original.width = 0
        queue()
      }
      photo.src = url
    }
    const theme = new MutationObserver(load)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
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
      theme.disconnect()
      size.disconnect()
      visible.disconnect()
    }
  }, [])
  return <canvas className="painting lake" aria-hidden="true" ref={ref} />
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
