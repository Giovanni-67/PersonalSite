import { mobileCourt } from './mobileCourt'
import { environmentUrl } from './environmentUrl'
import { useEffect, useRef } from 'react'
import { mountName } from './courtyardName'
import { performanceProgress } from './cinematicPlayback'

// The live opening hands off to a recording of the encounter.
export default function CinematicHero({ onComplete }) {
  const host = useRef(null), surface = useRef(null), name = useRef(null), video = useRef(null)
  useEffect(() => {
    const root = host.current, film = video.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const portrait = matchMedia('(max-aspect-ratio: 4/5)')
    // Keep the same framing and timing on constrained connections.
    const connection = navigator.connection
    const limited = connection?.saveData || ['slow-2g', '2g', '3g'].includes(connection?.effectiveType)
    const events = new AbortController(), options = { signal: events.signal }
    // The name is invisible until the entrance. Let the loader paint first.
    let stopName
    const nameFrame = requestAnimationFrame(() => {
      stopName = mountName(name.current, surface.current)
    })
    let state = 'intro', frame = 0, timeout = 0, restedAt = Infinity
    let lastWheel = -Infinity, wheelIntent = null, touchStart = null
    let source = '', switching = false, resumeTime = 0
    const phone = matchMedia('(max-width: 680px)')
    let pendingFrame
    const active = () => state === 'playing' || state === 'loading'
    function setState(next) {
      state = next
      if (state === 'resting') {
        restedAt = performance.now()
        wheelIntent = null
        touchStart = null
      }
      root.dataset.state = next
      root.dispatchEvent(new CustomEvent('cinematic-state', { detail: { state: next } }))
    }
    function selectSource() {
      const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
      const next = environmentUrl(`encounter-${theme}-${portrait.matches ? 'portrait' : 'desktop'}${limited ? '-lite' : ''}.mp4?v=ink-court-16`)
      if (source === next) return
      cancelReveal()
      if (active()) {
        delete root.dataset.filmReady
        beginLoading()
      }
      switching = active(); resumeTime = switching ? film.currentTime : 0
      source = next; film.src = next; film.load()
    }
    function paint() {
      frame = 0
      if (state !== 'playing') return
      const progress = performanceProgress(6.5 + film.currentTime)
      if (root.dataset.progress === progress.toFixed(5)) {
        frame = requestAnimationFrame(paint)
        return
      }
      root.dataset.progress = progress.toFixed(5)
      root.style.setProperty('--arrival', 1 - Math.min(1, progress / .20))
      // Start the handoff as the engraved rim crosses the frame. The tail
      // of the capture includes the inside of the model and the empty sky.
      if (progress >= .8465) return finish()
      frame = requestAnimationFrame(paint)
    }
    function finish(jump = true) {
      cancelReveal()
      clearTimeout(timeout); cancelAnimationFrame(frame); film.pause()
      if (!jump) { setState('complete'); return }
      setState('transition')
      // Hold the last decoded frame while React reveals About.
      document.documentElement.setAttribute('data-cinematic-handoff', '')
      timeout = setTimeout(() => {
        setState('complete')
        onComplete()
      }, 90)
    }
    async function play() {
      if (!active() || motion.matches) return
      try {
        if (switching) { film.currentTime = resumeTime; switching = false }
        await film.play()
        if (!active()) { film.pause(); return }
      } catch { if (active() && !switching) finish() }
    }
    function trigger() {
      if (state !== 'resting') return
      film.preload = 'auto'
      selectSource()
      // A failed preload will not emit a second error when the visitor scrolls.
      if (film.error) { finish(); return }
      beginLoading()
      play()
    }
    function beginLoading() {
      clearTimeout(timeout)
      setState('loading')
      timeout = setTimeout(() => { if (active()) finish() }, 20000)
    }

    function ownsInput(event) {
      return !motion.matches && state !== 'complete' && scrollY <= root.offsetTop + 8 &&
        !document.querySelector('dialog[open]') && !event.defaultPrevented
    }
    function consume(event) {
      if (event.cancelable) event.preventDefault()
      return state === 'resting' && event.timeStamp >= restedAt
    }
    // Resume after buffering or replacing the film mid-playback.
    film.addEventListener('canplay', () => {
      if (active() && switching) play()
    }, options)
    function cancelReveal() {
      pendingFrame?.abort()
      pendingFrame = null
    }
    function reveal() {
      if (state !== 'loading' || switching || disposed || film.paused || film.error) return
      clearTimeout(timeout)
      root.dataset.filmReady = 'true'
      setState('playing')
      cancelAnimationFrame(frame)
      paint()
    }
    film.addEventListener('playing', () => {
      if (state !== 'loading' || switching || pendingFrame) return
      if (!phone.matches || root.dataset.filmReady) return reveal()

      // Safari can start its media clock before the video layer has pixels.
      const gate = pendingFrame = new AbortController()
      let raf, callback
      gate.signal.onabort = () => {
        cancelAnimationFrame(raf)
        if (callback != null) film.cancelVideoFrameCallback?.(callback)
      }
      function presented() {
        if (gate.signal.aborted) return
        raf = requestAnimationFrame(() => {
          if (gate.signal.aborted) return
          pendingFrame = null
          reveal()
        })
      }
      if (film.requestVideoFrameCallback) {
        callback = film.requestVideoFrameCallback(presented)
      } else {
        // Older WebKit: require advancing playback with decoded data and a paint.
        const start = film.currentTime
        function check() {
          if (film.readyState >= 2 && film.currentTime > start && !film.seeking) presented()
          else raf = requestAnimationFrame(check)
        }
        raf = requestAnimationFrame(check)
      }
    }, options)
    film.addEventListener('pause', cancelReveal, options)
    film.addEventListener('waiting', () => {
      cancelReveal()
      if (state === 'playing') beginLoading()
    }, options)
    film.addEventListener('ended', () => finish(), options)
    film.addEventListener('error', () => { if (active()) finish() }, options)
    // A drag looks around the courtyard. Only a new, stationary press starts the film.
    let press
    root.addEventListener('pointerdown', e => {
      press = e.isPrimary && !e.button && !e.ctrlKey && !e.shiftKey && !e.metaKey && !e.altKey &&
        state === 'resting' && e.timeStamp >= restedAt && ownsInput(e) ? e : null
    }, options)
    const moved = e => !press || e.pointerId !== press.pointerId ||
      Math.hypot(e.clientX - press.clientX, e.clientY - press.clientY) > 7
    root.addEventListener('pointermove', e => { if (moved(e)) press = null }, options)
    root.addEventListener('pointercancel', () => { press = null }, options)
    root.addEventListener('pointerup', e => {
      const tap = !moved(e)
      press = null
      if (tap && ownsInput(e) && consume(e)) trigger()
    }, options)
    window.addEventListener('wheel', e => {
      if (e.ctrlKey || !e.deltaY || !ownsInput(e)) return
      // Latch eligibility at the start of the burst, including events before rest.
      const fresh = e.timeStamp - lastWheel > 250
      lastWheel = e.timeStamp
      if (fresh) wheelIntent = 0
      if (!consume(e) || e.deltaY < 0) { wheelIntent = null; return }
      if (wheelIntent === null) return
      wheelIntent += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1)
      if (wheelIntent >= 18) trigger()
    }, { ...options, passive: false })
    window.addEventListener('touchstart', e => {
      touchStart = ownsInput(e) && state === 'resting' && e.timeStamp >= restedAt && e.touches.length === 1
        ? e.touches[0] : null
    }, { ...options, passive: true })
    window.addEventListener('touchmove', e => {
      if (e.touches.length !== 1 || !ownsInput(e) || !consume(e) || !touchStart) return
      const finger = e.touches[0]
      const dy = touchStart.clientY - finger.clientY
      if (finger.identifier === touchStart.identifier && dy >= 18 && dy > Math.abs(finger.clientX - touchStart.clientX)) trigger()
    }, { ...options, passive: false })
    window.addEventListener('keydown', e => {
      if (e.target.closest('input,textarea,select,button,a,[contenteditable]')) return
      if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.shiftKey && ownsInput(e)) {
        if (consume(e) && !e.repeat) trigger()
      }
      if (e.key === 'Escape' && active()) finish()
    }, options)
    document.addEventListener('click', e => {
      const link = e.target.closest('a[href^="#"]')
      if (!link) return
      if (active()) finish(false)
    }, options)
    window.addEventListener('hashchange', () => {
      const target = document.getElementById(location.hash.slice(1))
      if (!target) return
      if (active()) finish(false)
      // Cancel an in-flight native anchor scroll before following history/hash navigation.
      target.scrollIntoView({ behavior: 'instant', block: 'start' })
    }, options)
    window.addEventListener('scroll', () => {
      if (active() && scrollY > root.offsetTop + 12) finish(false)
    }, { ...options, passive: true })
    // Metadata only, after the phone courtyard has rendered. Leave auto to the tap.
    const scene = new MutationObserver(() => {
      if (!root.dataset.sceneReady) return
      scene.disconnect()
      prepareFilm()
    })
    if (phone.matches) scene.observe(root, { attributes: true, attributeFilter: ['data-scene-ready'] })
    function prepareFilm() {
      if (motion.matches) {
        if (active()) finish()
        if (source) {
          source = ''
          film.removeAttribute('src')
          film.load()
        }
        return
      }
      const warm = state === 'resting' || (state === 'intro' && phone.matches && root.dataset.sceneReady)
      if (active() || (warm && !limited && !document.hidden)) selectSource()
    }
    motion.addEventListener('change', prepareFilm, options)
    portrait.addEventListener('change', prepareFilm, options)
    const theme = new MutationObserver(prepareFilm)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    let stopCourt, disposed = false
    const entered = () => {
      if (state !== 'intro') return
      setState('resting')
      prepareFilm()
    }
    root.addEventListener('introduction-complete', entered, options)
    const fallback = () => {
      import('./courtyard').then(({mountCourt}) => {
        if (!disposed) stopCourt = mountCourt(surface.current.querySelector('.terrain-view'), root, {introductionOnly:true})
      }).catch(() => {
        if (disposed) return
        root.dataset.courtReady = 'fallback'
        root.dataset.sceneReady = 'true'
        root.style.setProperty('--arrival', '1')
        entered()
      })
    }
    setState('intro')
    const canvas = surface.current.querySelector('.terrain-view')
    if (matchMedia('(max-width: 680px)').matches && canvas.transferControlToOffscreen && window.Worker) {
      try { stopCourt = mobileCourt(canvas,root,motion,entered,fallback) }
      catch { fallback() }
    } else fallback()
    root.dataset.rendered = 'true'; root.dataset.progress = '0.00000'
    return () => {
      cancelReveal()
      scene.disconnect()
      disposed = true; stopCourt?.(); document.documentElement.removeAttribute('data-cinematic-handoff'); clearTimeout(timeout); cancelAnimationFrame(frame); events.abort(); theme.disconnect(); cancelAnimationFrame(nameFrame); stopName?.()
      film.pause(); film.removeAttribute('src'); film.load()
    }
  }, [])
  return <section ref={host} id="top" className="courtyard-scroll cinematic-video" data-state="intro" aria-labelledby="landscape-name">
    <div className="landscape courtyard" ref={surface}>
      <canvas className="terrain-view" aria-hidden="true" />
      <div className="site-loader courtyard-loading" aria-live="polite">
        <div className="site-loader__mark">Giovanni Peila</div>
        <div className="site-loader__line"><span /></div>
        <p>Loading portfolio</p>
      </div>
      <video ref={video} muted playsInline preload="metadata" aria-hidden="true" />
      <h1 id="landscape-name"><span className="sr-only">Giovanni Peila</span><canvas ref={name} aria-hidden="true" /></h1>
    </div>
  </section>
}
