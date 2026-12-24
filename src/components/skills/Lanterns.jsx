import { lanternMotion } from './lanternMotion'
import { useLayoutEffect, useRef } from 'react'

const silk = new Image()
silk.src = import.meta.env.BASE_URL + 'assets/ink/silk.webp'

// Project the mark across the curved paper and let the ribs and fibers
// modulate the pigment. Keep the original brand colors for recognition.
function paint(canvas, image) {
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(silk, 0, 0, 512, 464)
  // Keep the silk grain and gold borders, with the mark on a pale roundel.
  ctx.globalCompositeOperation = 'source-atop'
  const red = ctx.createLinearGradient(0, 124, 0, 326)
  red.addColorStop(0, '#aa0b10e8')
  red.addColorStop(.32, '#ea2922dd')
  red.addColorStop(.72, '#c20d16ef')
  red.addColorStop(1, '#890817ec')
  ctx.fillStyle = red
  ctx.beginPath()
  ctx.moveTo(64, 134)
  ctx.quadraticCurveTo(256, 118, 448, 134)
  ctx.lineTo(480, 144)
  ctx.lineTo(480, 320)
  ctx.quadraticCurveTo(256, 331, 32, 320)
  ctx.lineTo(32, 144)
  ctx.fill()
  ctx.strokeStyle = '#f5c769'
  ctx.lineWidth = 4
  for (const rib of [-1, -.66, -.33, .33, .66, 1]) {
    ctx.beginPath()
    ctx.moveTo(256 + rib * 148, 125)
    ctx.bezierCurveTo(256 + rib * 222, 180, 256 + rib * 222, 268, 256 + rib * 148, 324)
    ctx.stroke()
  }
  ctx.fillStyle = '#fff2cf'
  ctx.beginPath()
  ctx.arc(256, 224, 96, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 0.99
  for (let i = 0; i < 128; i++) {
    const angle = (i - 64) / 101
    const h = 126 * Math.cos(angle * 0.49)
    ctx.drawImage(image, i * 2, 0, 2, 256, 256 + Math.sin(angle) * 112, 224 - h / 2, 2, h)
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1
}
export default function Lanterns({ icons, names, selected, select, list, filtered, returning }) {
  const field = useRef(null)
  const moved = useRef(false)
  const controller = useRef()
  useLayoutEffect(() => {
    // Reuse painted canvases by skill name when regrouping on one cord.
    const flights = Array.from(field.current.querySelectorAll('button'), (button, i) => {
      const canvas = button.querySelector('canvas')
      const flight = { button, canvas, pivot: canvas.parentElement, angle: 0, speed: 0, phase: i * 2.4 }
      if (canvas.dataset.painted) return flight
      const image = new Image()
      image.src = icons[i]
      Promise.all([silk.decode(), image.decode()])
        .then(() => {
          if (canvas.isConnected) {
            paint(canvas, image)
            canvas.dataset.painted = 'true'
          }
        })
        .catch(() => {
          if (silk.naturalWidth) canvas.getContext('2d').drawImage(silk, 0, 0, 512, 464)
        })
      return flight
    })
    const reduce = matchMedia('(max-width: 720px), (prefers-reduced-motion: reduce)')
    const root = field.current
    // Match every pivot to its point on the same quadratic suspension cord.
    function suspend() {
      const width = root.clientWidth
      if (!width) return
      flights.forEach(({ button }) => {
        const column = (button.offsetLeft + button.offsetWidth / 2) / width
        button.style.setProperty('--anchor', 4 * column * (1 - column) * 13 + '%')
      })
    }
    const layout = new ResizeObserver(suspend)
    suspend()
    layout.observe(root)
    // The full grid mounts with new flights. Start its lift before the first
    // paint, keeping the shared skills at their previous screen positions.
    let showingList = list
    const motion = lanternMotion(root, flights, showingList)
    let frame,
      last = 0,
      t = 0,
      active = !!returning,
      drag
    if (returning) {
      motion.switchTo(false, false, returning)
      motion.advance(0)
    }
    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.045)
      if (dt < 0.015 && !drag && !reduce.matches && active) {
        frame = requestAnimationFrame(tick)
        return
      }
      last = now
      t += dt
      if (root.closest('.gravity-stage').dataset.phase !== 'hang') {
        if (motion.advance(dt) && active && !reduce.matches) frame = requestAnimationFrame(tick)
        return
      }
      for (const f of flights) {
        if (reduce.matches) {
          f.angle = f.speed = 0
        } else if (drag?.f !== f) {
          const breeze = 4 * Math.sin(t * 1.6 + f.phase * 0.23) + 2 * Math.cos(t * 2.4 + f.phase)
          f.speed += ((breeze - f.angle) * (23 + 4 * Math.sin(f.phase)) - f.speed * 2.2) * dt
          f.angle += f.speed * dt
        }
        f.pivot.style.transform = `rotate(${f.angle}deg)`
      }
      if (active && !reduce.matches) frame = requestAnimationFrame(tick)
    }
    function resume() {
      cancelAnimationFrame(frame)
      if (reduce.matches || !active) motion.settle(showingList)
      if (active) {
        last = performance.now() - 17
        tick(performance.now())
      }
    }
    function start(e) {
      if (e.button !== 0 || !e.isPrimary) return
      const f = flights.find((f) => f.button.contains(e.target))
      if (!f) return
      moved.current = false
      f.button.setPointerCapture(e.pointerId)
      drag = { f, start: e.clientX, x: e.clientX, time: e.timeStamp }
    }
    function move(e) {
      if (!drag || !drag.f.button.hasPointerCapture(e.pointerId) || reduce.matches) return
      const { f, x, time } = drag
      if (Math.abs(e.clientX - drag.start) > 5) moved.current = true
      const dt = Math.max(0.016, (e.timeStamp - time) / 1000)
      const dx = ((e.clientX - x) * 80) / f.pivot.offsetHeight
      f.angle = Math.max(-42, Math.min(42, f.angle - dx))
      f.speed = Math.max(-140, Math.min(140, -dx / dt))
      drag.x = e.clientX
      drag.time = e.timeStamp
    }
    const end = () => {
      drag = null
    }
    const events = { pointerdown: start, pointermove: move, lostpointercapture: end, pointercancel: end }
    for (const [type, fn] of Object.entries(events)) root.addEventListener(type, fn)
    const observer = new IntersectionObserver(([e]) => {
      active = e.isIntersecting
      resume()
    })
    controller.current = (next) => {
      drag = null
      // Filtering remounts the observer. A quick view change can arrive
      // before its first callback, while the new cord is already visible.
      if (next !== showingList && !active && !reduce.matches) {
        const rect = root.getBoundingClientRect()
        active = rect.bottom > 0 && rect.top < innerHeight
      }
      showingList = next
      motion.switchTo(next, reduce.matches || !active)
      resume()
    }
    observer.observe(root)
    reduce.addEventListener('change', resume)
    return () => {
      cancelAnimationFrame(frame)
      for (const f of flights) f.button.removeAttribute('data-hooked')
      layout.disconnect()
      observer.disconnect()
      reduce.removeEventListener('change', resume)
      for (const [type, fn] of Object.entries(events)) root.removeEventListener(type, fn)
    }
  }, [icons])
  useLayoutEffect(() => {
    controller.current(list)
  }, [list, icons])
  return (
    <div
      className="lanterns"
      ref={field}
      inert={list}
      style={filtered ? { '--count': names.length } : undefined}
    >
      {filtered && <div className="project-cord" aria-hidden="true" />}
      {names.map((name, i) => (
        <button
          key={name}
          type="button"
          aria-label={name}
          aria-pressed={selected === name}
          style={{
            '--depth': 0.89 + 0.11 * Math.sin(i * 8) ** 2,
            '--drop': 4 + 5 * Math.cos(i * 1.7) ** 2 + '%',
          }}
          onClick={(event) => {
            if (!event.detail || !moved.current) select(selected === name ? null : name)
          }}
        >
          <i className="pendant" aria-hidden="true">
            <canvas width="512" height="464" />
          </i>
          <span>{name}</span>
        </button>
      ))}
    </div>
  )
}
