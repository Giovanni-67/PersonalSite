import { useEffect, useRef } from 'react'
import { createContourRenderer, wakeCount } from './contourRenderer'
import './ContourBackground.css'

export default function ContourBackground({ detail = false }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const surface = canvas.parentElement
    const hero = detail ? null : surface.querySelector('.landscape')
    const about = detail ? null : surface.querySelector('#about')
    const mobile = matchMedia('(max-width: 899px)')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const wake = new Float32Array(wakeCount * 4)
    const origin = new Float32Array(2)
    const listeners = new AbortController()
    const options = { passive: true, signal: listeners.signal }
    const start = performance.now()
    let renderer, frame = 0, nextWake = 0, lastWake = -Infinity, lastMove = -Infinity
    let previousX = 0, previousY = 0, lastDraw = -Infinity

    function schedule() {
      if (renderer && !frame && !document.hidden) frame = requestAnimationFrame(draw)
    }

    function draw(now) {
      frame = 0
      if (document.hidden) return
      const releasing = !reduced.matches && about?.hasAttribute('data-emerging')
      const edge = hero && !releasing ? Math.max(0, hero.getBoundingClientRect().bottom) : 0
      canvas.style.setProperty('--contour-inset', edge + 'px')
      if (edge >= innerHeight || (detail && surface.hasAttribute('data-crumpling'))) return
      if (!detail && document.querySelector('.project-dialog[open]')) {
        // The project sheet owns the visible surface while modal.
        return
      }
      // Keep the final scroll/resize update even if it arrives between frames.
      if (!reduced.matches && now - lastDraw < 30) { schedule(); return }
      if (reduced.matches || now - lastDraw >= 30) {
        lastDraw = now
        const width = canvas.clientWidth
        const height = canvas.clientHeight
        if (!width || !height) return
        const scale = Math.min(.85, 1500 / width, 1000 / height)
        origin[1] = detail ? surface.scrollTop : window.scrollY
        const time = (now - start) / 1000
        renderer.draw(width, height, scale, reduced.matches ? 0 : time,
          document.documentElement.dataset.theme === 'light', origin, wake)
      }
      if (!reduced.matches && (now - start) / 1000 - lastWake < 2.8) schedule()
    }

    function disturb(event) {
      if (mobile.matches || reduced.matches || !event.isPrimary || !surface.contains(event.target)) return
      if (detail !== Boolean(event.target.closest('.project-dialog'))) return
      if (hero?.contains(event.target)) return
      if (event.type === 'pointerdown' && event.button !== 0) return
      const time = (performance.now() - start) / 1000
      const elapsed = time - lastMove
      const x = event.clientX
      const y = event.clientY + (detail ? surface.scrollTop : window.scrollY)
      const moving = event.type === 'pointermove' && elapsed > 0 && elapsed < .12
      const vx = moving ? (x - previousX) / elapsed : 0
      const vy = moving ? (y - previousY) / elapsed : 0
      const distance = Math.hypot(x - previousX, y - previousY)
      const speed = Math.hypot(vx, vy)
      const pressed = event.type === 'pointerdown'
      previousX = x
      previousY = y
      lastMove = time
      // A still cursor adds no force. Hovering and dragging both leave wakes,
      // sampled by time and travel so dense pointer events cannot flood the shader.
      if (pressed || (moving && speed > 35 && distance > 2 && time - lastWake > .08)) {
        const strength = pressed ? 1 : Math.min(.8, .2 + speed / 1200) * (event.buttons & 1 ? 1 : .7)
        wake.set([x, y, time, strength], nextWake * 4)
        nextWake = (nextWake + 1) % wakeCount
        lastWake = time
        schedule()
      }
    }

    function dispose() {
      cancelAnimationFrame(frame)
      frame = 0
      renderer?.dispose()
      renderer = undefined
      delete canvas.dataset.contourReady
    }

    function initialize() {
      try {
        renderer = createContourRenderer(canvas)
      } catch {
        return // The solid theme color remains available without WebGL.
      }
      canvas.dataset.contourReady = 'true'
      schedule()
    }

    function changeMotion() {
      wake.fill(0)
      lastMove = -Infinity
      schedule()
    }

    window.addEventListener('scroll', schedule, options)
    window.addEventListener('resize', schedule, options)
    if (detail) surface.addEventListener('scroll', schedule, options)
    surface.addEventListener('pointermove', disturb, { ...options, capture: true })
    surface.addEventListener('pointerdown', disturb, { ...options, capture: true })
    document.addEventListener('visibilitychange', schedule, options)
    reduced.addEventListener('change', changeMotion, options)
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      dispose()
    }, { signal: listeners.signal })
    canvas.addEventListener('webglcontextrestored', initialize, options)
    const theme = new MutationObserver(schedule)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    // Unrelated DOM updates should not wake an idle renderer.
    const isCovered = () => detail
      ? surface.hasAttribute('data-crumpling')
      : Boolean(document.querySelector('.project-dialog[open]'))
    let covered = isCovered()
    const overlays = new MutationObserver(() => {
      const next = isCovered()
      if (next === covered) return
      covered = next
      schedule()
    })
    overlays.observe(document.body, {subtree:true,childList:true,attributes:true,attributeFilter:['open','data-crumpling']})
    if (about) theme.observe(about, { attributes: true, attributeFilter: ['data-emerging'] })
    initialize()

    return () => {
      listeners.abort()
      theme.disconnect()
      overlays.disconnect()
      dispose()
    }
  }, [detail])

  return <canvas ref={canvasRef} className="contour-background" aria-hidden="true" />
}
