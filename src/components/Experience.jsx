import { useLayoutEffect, useRef, useState } from 'react'
import { experience } from '../data/portfolio'
import './Experience.css'

const clamp = (value, low, high) => Math.max(low, Math.min(high, value))

// Month-based spacing, compressed to keep long appointments within reach.
function duration(date) {
  const [from, to] = date.split(' – ')
  if (!to) return 0
  const a = new Date(`1 ${from} UTC`)
  const b = new Date(`1 ${to} UTC`)
  return (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth()
}

function drawRibbon(context, width, height, offset, speed, focus, ink, surface) {
  context.clearRect(0, 0, width, height)
  const rows = 9
  const columns = Math.ceil(width / 14) + 18
  const first = Math.floor(offset / 14) - 9
  const mesh = []
  for (let col = 0; col < columns; col++) {
    const world = (first + col) * 14
    const x = world - offset
    const dx = (x - focus) / Math.max(85, width * .23)
    const falloff = Math.exp(-dx * dx * 2)
    const phase = world * .008
    const pinch = 1 - Math.abs(speed) * falloff * .8
    const center = height * .53 + 9 * Math.sin(phase) + speed * falloff * 12
    mesh.push(Array.from({ length: rows }, (_, index) => {
      const u = index / (rows - 1) * 2 - 1
      const thickness = 18 + 9 * Math.sin(phase * .69)
      return [
        x + u * 13 * Math.cos(phase * .65) + speed * falloff * (1 - u * u) * 55,
        center + u * thickness * pinch + (1 - u * u) * 6 * Math.cos(phase),
      ]
    }))
  }
  function trace(points) {
    context.moveTo(...points[0])
    for (let i = 1; i < points.length; i++) context.lineTo(...points[i])
  }
  context.beginPath()
  trace(mesh.map(col => col[0]).concat(mesh.map(col => col[rows - 1]).reverse()))
  context.closePath()
  context.fillStyle = surface
  context.fill()
  context.strokeStyle = ink
  context.lineWidth = .9
  context.globalAlpha = .36
  context.beginPath()
  for (const col of mesh) trace(col)
  for (let row = 1; row < rows - 1; row++) trace(mesh.map(col => col[row]))
  context.stroke()
  context.globalAlpha = .83
  context.beginPath()
  trace(mesh.map(col => col[0]))
  trace(mesh.map(col => col[rows - 1]))
  context.stroke()
  context.globalAlpha = 1
}

export default function Experience() {
  const [selected, setSelected] = useState(0)
  const stage = useRef(null)
  const canvas = useRef(null)
  const track = useRef(null)
  const eventRefs = useRef([])
  const api = useRef(null)
  const selectedRef = useRef(0)

  function select(index, focus = false) {
    const next = clamp(index, 0, experience.length - 1)
    setSelected(next)
    selectedRef.current = next
    api.current?.align(next)
    if (focus) eventRefs.current[next]?.querySelector('button').focus({ preventScroll: true })
  }

  useLayoutEffect(() => {
    const scroller = track.current
    const drawing = canvas.current
    const pen = drawing.getContext('2d')
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0, lastTime = 0, velocity = 0, bend = 0, bendRate = 0, impulse = 0
    let width = 0, height = 0, focus = 0, ink = '', surface = '', previousOffset = 0
    let destination = null, alignUntil = 0, dragging = null, wasDrag = false, visible = true
    let shouldSelect = false
    function paint() {
      if (pen && width && height) drawRibbon(pen, width, height, scroller.scrollLeft, reduce.matches ? 0 : bend, focus, ink, surface)
    }
    function schedule() {
      if (visible && !frame) frame = requestAnimationFrame(tick)
    }
    function target(index) {
      return clamp(eventRefs.current[index].offsetLeft + eventRefs.current[index].offsetWidth / 2 - scroller.clientWidth / 2, 0, scroller.scrollWidth - scroller.clientWidth)
    }
    function tick(now) {
      frame = 0
      const dt = clamp(now - (lastTime || now - 16), 1, 32)
      lastTime = now
      if (destination !== null) {
        const gap = target(destination) - scroller.scrollLeft
        if (reduce.matches || Math.abs(gap) < 1) {
          scroller.scrollLeft = target(destination)
          if (reduce.matches || now > alignUntil) destination = null
        } else scroller.scrollLeft += Math.sign(gap) * Math.max(1, Math.abs(gap) * (1 - Math.exp(-dt / 64)))
      } else if (!dragging && Math.abs(velocity) > .025) {
        const previous = scroller.scrollLeft
        scroller.scrollLeft += velocity * dt
        velocity *= Math.exp(-dt / 170)
        if (previous === scroller.scrollLeft) velocity = 0
      } else velocity = 0
      const offset = scroller.scrollLeft
      const movement = (offset - previousOffset) / dt
      previousOffset = offset
      impulse = Math.abs(movement) > .025 ? clamp(movement / 2.3, -1, 1) : impulse * Math.exp(-dt / 65)
      bendRate += ((impulse - bend) * .00048 - bendRate * .036) * dt
      bend = clamp(bend + bendRate * dt, -1, 1)
      if (reduce.matches || (Math.abs(impulse) + Math.abs(bend) + Math.abs(bendRate) < .003)) bend = bendRate = impulse = 0
      for (const el of eventRefs.current) {
        const distance=(el.offsetLeft+el.offsetWidth/2-offset)/scroller.clientWidth-.5
        const local=bend*Math.exp(-distance*distance*4)
        el.style.transform=local ? `skewX(${local*7}deg) scale(${1+local*distance*.4},${1-Math.abs(local)*.10}) translateY(${local*distance*24}px)` : ''
      }
      paint()
      if (shouldSelect && !dragging && !velocity && destination === null) {
        shouldSelect = false
        const limit = scroller.scrollWidth - scroller.clientWidth
        const next = offset >= limit - 2 && limit > 0 ? experience.length - 1 : eventRefs.current.reduce((best, el, i) => Math.abs(target(i) - offset) < Math.abs(target(best) - offset) ? i : best, 0)
        if (next !== selectedRef.current) select(next)
      }
      if (velocity || bend || impulse || destination !== null) schedule()
      else lastTime = 0
    }
    function resize() {
      const bounds = drawing.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = bounds.width
      height = bounds.height
      drawing.width = Math.max(1, Math.round(width * dpr))
      drawing.height = Math.max(1, Math.round(height * dpr))
      pen?.setTransform(dpr, 0, 0, dpr, 0, 0)
      focus = width / 2
      ink = getComputedStyle(drawing).color
      surface = getComputedStyle(drawing).backgroundColor
      paint()
    }
    function start(e) {
      if (!e.isPrimary || e.button !== 0) return
      destination = null
      velocity = 0
      wasDrag = false
      shouldSelect = false
      dragging = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, time: e.timeStamp, speed: 0 }
      focus = e.clientX - scroller.getBoundingClientRect().left
    }
    function move(e) {
      if (!dragging || dragging.id !== e.pointerId) return
      const dx = e.clientX - dragging.x
      if (!wasDrag && Math.abs(e.clientY - dragging.y) > Math.abs(dx) + 5) { dragging = null; return }
      if (!wasDrag && Math.abs(dx) < 5) return
      if (!wasDrag) {
        scroller.setPointerCapture(e.pointerId)
        scroller.dataset.scrubbing = 'true'
      }
      wasDrag = true
      const distance = dragging.lastX - e.clientX
      const elapsed = Math.max(5, e.timeStamp - dragging.time)
      dragging.speed = clamp(.32 * dragging.speed + .68 * distance / elapsed, -3.5, 3.5)
      dragging.lastX = e.clientX
      dragging.time = e.timeStamp
      scroller.scrollLeft += distance
      schedule()
    }
    function release(e) {
      if (!dragging || dragging.id !== e.pointerId) return
      const cancelled = e.type === 'pointercancel' || e.type === 'lostpointercapture'
      if (wasDrag && !cancelled) {
        velocity = reduce.matches || e.timeStamp - dragging.time > 110 ? 0 : dragging.speed
        shouldSelect = true
      }
      dragging = null
      delete scroller.dataset.scrubbing
      if (scroller.hasPointerCapture(e.pointerId)) scroller.releasePointerCapture(e.pointerId)
      schedule()
    }
    function leave(e) { if (!wasDrag) release(e) }
    function cancelClick(e) { if (wasDrag && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); wasDrag = false } }
    function stop() {
      cancelAnimationFrame(frame)
      frame = lastTime = velocity = bend = impulse = bendRate = 0
      destination = null
      shouldSelect = false
      if (dragging && scroller.hasPointerCapture(dragging.id)) scroller.releasePointerCapture(dragging.id)
      dragging = null
      delete scroller.dataset.scrubbing
      previousOffset = scroller.scrollLeft
      paint()
    }
    api.current = { align(index) { velocity = 0; shouldSelect = false; destination = index; alignUntil = performance.now() + 380; schedule() } }
    const sizes = new ResizeObserver(resize)
    sizes.observe(drawing)
    const appearance = new MutationObserver(resize)
    appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (!visible) stop(); else paint() })
    viewport.observe(stage.current)
    function visibilityChange() { if (document.hidden) stop() }
    function onScroll() { schedule() }
    const listeners = { pointerdown: start, pointermove: move, pointerup: release, pointerleave: leave, pointercancel: release, lostpointercapture: release, scroll: onScroll }
    for (const [name, fn] of Object.entries(listeners)) scroller.addEventListener(name, fn)
    scroller.addEventListener('click', cancelClick, true)
    reduce.addEventListener('change', stop)
    document.addEventListener('visibilitychange', visibilityChange)
    resize()
    return () => {
      for (const [name, fn] of Object.entries(listeners)) scroller.removeEventListener(name, fn)
      scroller.removeEventListener('click', cancelClick, true)
      reduce.removeEventListener('change', stop)
      document.removeEventListener('visibilitychange', visibilityChange)
      sizes.disconnect(); appearance.disconnect(); viewport.disconnect(); stop(); api.current = null
    }
  }, [])

  return <section id="experience" className="career" aria-labelledby="experience-heading">
    <div className="academic-width">
      <header className="career__header">
        <h2 id="experience-heading" className="academic-heading">Experience <span>/ Leadership</span></h2>
        <div className="career__controls">
          {[-1, 1].map(direction => <button type="button" key={direction} aria-label={direction < 0 ? 'Previous experience' : 'Next experience'} disabled={selected + direction < 0 || selected + direction >= experience.length} onClick={() => select(selected + direction)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{ transform: direction < 0 ? 'rotate(180deg)' : undefined }}><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
          </button>)}
        </div>
      </header>
      <div className="career__stage" ref={stage}>
        <canvas ref={canvas} className="career__mesh" aria-hidden="true" />
        <div className="career__scroller" ref={track} role="group" aria-label="Experience timeline">
          <ol className="career__events">{experience.map((item, index) => <li
            key={item.organization} ref={node => { eventRefs.current[index] = node }}
            className={selected === index ? 'career__event career__event--active' : 'career__event'}
            style={{ '--tenure': Math.min(duration(item.date), 22) }}>
            <h3><button type="button" aria-expanded={selected === index} aria-controls={`career-detail-${index}`}
              onClick={() => select(index)} onKeyDown={event => {
                const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: experience.length - 1 }[event.key]
                if (next !== undefined) { event.preventDefault(); select(next, true) }
              }}>
              <span className="career__date">{item.date}</span>
              <span className="career__role">{item.role}</span>
              <span className="career__organization">{item.organization}{item.location && ` · ${item.location}`}</span>
            </button></h3>
            <p id={`career-detail-${index}`} hidden={selected !== index}>{item.description}</p>
          </li>)}</ol>
        </div>
      </div>
    </div>
  </section>
}
