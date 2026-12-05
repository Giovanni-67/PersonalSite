import { useEffect, useRef } from 'react'
import { createParticleSculpture } from './particleSculpture'

export default function FluidSurface() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const hero = canvas.closest('.hero')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let sculpture
    try {
      sculpture = createParticleSculpture(canvas)
    } catch {
      return undefined
    }

    let width = 0, height = 0, quality = 1
    let visible = true, contextLost = false, frame = 0, previousFrame = 0
    let windowTime = 0, windowFrames = 0, fastWindows = 0

    function schedule() {
      if (visible && !contextLost && !document.hidden && width && height && !frame) {
        frame = requestAnimationFrame(draw)
      }
    }

    function resizeRendering() {
      if (width && height) sculpture.resize(width, height, quality)
    }

    function adaptQuality(elapsed) {
      windowTime += elapsed
      if (++windowFrames < 36) return
      const average = windowTime / windowFrames
      windowFrames = windowTime = 0
      let nextQuality = quality
      if (average > 23) {
        nextQuality = Math.max(.5, quality * .82)
        fastWindows = 0
      } else if (average <= 17.3 && ++fastWindows >= 3) {
        nextQuality = Math.min(1, quality + .10)
        fastWindows = 0
      } else if (average > 17.3) {
        fastWindows = 0
      }
      if (nextQuality !== quality) {
        quality = nextQuality
        resizeRendering()
      }
    }

    function draw(now) {
      frame = 0
      const seconds = previousFrame ? (now - previousFrame) / 1000 : 0
      if (previousFrame && !reduced.matches) {
        const elapsed = now - previousFrame
        adaptQuality(elapsed)
      }
      previousFrame = now
      sculpture.render(seconds, reduced.matches)
      if (canvas.dataset.ready !== 'true') canvas.dataset.ready = 'true'
      if (!reduced.matches) schedule()
    }

    function resize() {
      const bounds = canvas.getBoundingClientRect()
      width = bounds.width
      height = bounds.height
      resizeRendering()
      schedule()
    }

    function move(event) {
      if (!reduced.matches && !contextLost && (event.pointerType !== 'touch' || event.buttons === 1)) sculpture.hover(event)
    }

    function leave() { sculpture.leave() }

    function click(event) {
      if (!reduced.matches && !contextLost && !event.target.closest('a, button')) sculpture.strike(event)
    }

    function stop() {
      cancelAnimationFrame(frame)
      frame = previousFrame = windowFrames = windowTime = fastWindows = 0
    }

    function visibilityChange() {
      if (!visible || document.hidden) {
        stop()
        leave()
      } else schedule()
    }

    function motionChange() {
      stop()
      leave()
      schedule()
    }

    function loseContext(event) {
      event.preventDefault()
      contextLost = true
      stop()
    }

    function restoreContext() {
      sculpture.dispose()
      sculpture = createParticleSculpture(canvas)
      contextLost = false
      resizeRendering()
      schedule()
    }

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio > .001
      visibilityChange()
    }, { threshold: [0, .001] })
    const themes = new MutationObserver(() => { sculpture.theme(reduced.matches); schedule() })
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const sizing = new ResizeObserver(resize)
    intersection.observe(canvas)
    sizing.observe(canvas)
    canvas.addEventListener('environmentready',schedule)
    hero.addEventListener('pointermove', move)
    hero.addEventListener('pointerleave', leave)
    hero.addEventListener('pointercancel', leave)
    hero.addEventListener('pointerup', leave)
    hero.addEventListener('click', click)
    canvas.addEventListener('webglcontextlost', loseContext)
    canvas.addEventListener('webglcontextrestored', restoreContext)
    document.addEventListener('visibilitychange', visibilityChange)
    reduced.addEventListener('change', motionChange)
    resize()

    return () => {
      stop()
      intersection.disconnect()
      sizing.disconnect()
      canvas.removeEventListener('environmentready',schedule)
      themes.disconnect()
      hero.removeEventListener('pointermove', move)
      hero.removeEventListener('pointerleave', leave)
      hero.removeEventListener('pointercancel', leave)
      hero.removeEventListener('pointerup', leave)
      hero.removeEventListener('click', click)
      canvas.removeEventListener('webglcontextlost', loseContext)
      canvas.removeEventListener('webglcontextrestored', restoreContext)
      document.removeEventListener('visibilitychange', visibilityChange)
      reduced.removeEventListener('change', motionChange)
      sculpture.dispose()
    }
  }, [])

  return <canvas ref={ref} className="fluid-surface" aria-hidden="true" />
}
