import { useEffect, useRef } from 'react'
import { mountName } from './courtyardName'
import { cinematicProgress } from './cinematicPlayback'

// The scene is rendered offline at 60 fps; only the name and input run live.
export default function CinematicHero() {
  const host = useRef(null), surface = useRef(null), name = useRef(null), video = useRef(null)
  useEffect(() => {
    const root = host.current, film = video.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const portrait = matchMedia('(max-aspect-ratio: 4/5)')
    const events = new AbortController(), options = { signal: events.signal }
    const stopName = mountName(name.current, surface.current)
    let state = 'intro', frame = 0, timeout = 0, departed = false, resetUntil = 0, press = null
    let intent = 0, lastIntent = 0, touchY = null, source = '', switching = false, resumeTime = 0
    const active = () => state === 'playing' || state === 'loading'
    function setState(next) { state = next; root.dataset.state = next; root.dispatchEvent(new CustomEvent('cinematic-state',{detail:{state:next}})) }
    function selectSource() {
      const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
      const next = `/assets/environments/encounter-${theme}-${portrait.matches ? 'portrait' : 'desktop'}.mp4?v=planted-lens-2`
      if (source === next) return
      switching = active(); resumeTime = switching ? film.currentTime : 0
      source = next; film.src = next; film.load()
    }
    function paint() {
      frame = 0
      if (state !== 'playing') return
      const progress = cinematicProgress(6.5 + film.currentTime)
      root.dataset.progress = progress.toFixed(5)
      root.style.setProperty('--arrival', 1 - Math.min(1, progress / .20))
      root.style.setProperty('--impact-flash', Math.max(0, Math.min(1, (progress - .852) / .004)))
      frame = requestAnimationFrame(paint)
    }
    function finish(jump = true) {
      clearTimeout(timeout); cancelAnimationFrame(frame); film.pause()
      departed = false
      if (!jump) { setState('complete'); return }
      setState('transition')
      root.style.setProperty('--impact-flash', '1')
      const about = document.getElementById('about')
      document.documentElement.setAttribute('data-cinematic-handoff', '')
      timeout = setTimeout(() => {
        about?.scrollIntoView({ behavior: 'instant', block: 'start' })
        setState('complete')
        requestAnimationFrame(() => document.documentElement.removeAttribute('data-cinematic-handoff'))
      }, 400)
    }
    function reset() {
      clearTimeout(timeout); cancelAnimationFrame(frame); film.pause(); film.currentTime = 0
      switching = false; resumeTime = 0; intent = 0; resetUntil = performance.now() + 450
      root.dataset.progress = '0.00000'; root.style.setProperty('--arrival', '1'); root.style.setProperty('--impact-flash','0'); setState('resting')
    }
    async function play() {
      if (!active() || motion.matches) return
      try {
        if (switching) { film.currentTime = resumeTime; switching = false }
        await film.play()
        if (!active()) { film.pause(); return }
        clearTimeout(timeout); setState('playing'); cancelAnimationFrame(frame); paint()
      } catch { if (active()) finish() }
    }
    function trigger() {
      if (motion.matches || state !== 'resting' || scrollY > root.offsetTop + 8 || performance.now() < resetUntil) return false
      setState('loading'); selectSource()
      timeout = setTimeout(() => { if (active()) finish() }, 20000)
      if (film.readyState >= 3) play()
      return true
    }
    function downward(amount, event) {
      if (matchMedia('(max-width: 899px)').matches && scrollY >= root.offsetTop + root.offsetHeight - 8) return
      if (state === 'intro') { if (event.cancelable) event.preventDefault(); return }
      if (active()) { if (event.cancelable) event.preventDefault(); return }
      if (amount <= 0 || state !== 'resting' || motion.matches || scrollY > root.offsetTop + 8) return
      const now = performance.now()
      if (now - lastIntent > 250) intent = 0
      lastIntent = now; intent += amount
      if (intent >= 18 && performance.now() >= resetUntil) {
        if (event.cancelable) event.preventDefault()
        trigger()
      }
    }
    film.addEventListener('canplay', () => {
      root.dataset.sceneReady = 'true'
      if (active()) play()
    }, options)
    film.addEventListener('waiting', () => {
      if (state === 'playing') { setState('loading'); timeout = setTimeout(() => finish(), 20000) }
    }, options)
    film.addEventListener('ended', () => finish(), options)
    film.addEventListener('error', () => { if (active()) finish() }, options)
    window.addEventListener('wheel', e => downward(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1), e), { ...options, passive: false })
    window.addEventListener('touchstart', e => { touchY = e.touches[0]?.clientY ?? null }, { ...options, passive: true })
    window.addEventListener('touchmove', e => {
      if (touchY !== null) { const y = e.touches[0]?.clientY ?? touchY; downward(touchY - y, e); touchY = y }
    }, { ...options, passive: false })
    window.addEventListener('keydown', e => {
      if (e.target.closest('input,textarea,select,button,a,[contenteditable]')) return
      if (['ArrowDown', 'PageDown', ' '].includes(e.key)) downward(24, e)
      if (e.key === 'Escape' && active()) finish()
    }, options)
    document.addEventListener('click', e => {
      const link = e.target.closest('a[href^="#"]')
      if (!link) return
      if (link.hash === '#top') reset()
      else if (active()) finish(false)
    }, options)
    const canvas = surface.current.querySelector('.terrain-view')
    canvas.addEventListener('pointerdown', e => {
      if (e.button === 0 && state === 'resting') press = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }, options)
    canvas.addEventListener('pointerup', e => {
      if (press?.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8) trigger()
      press = null
    }, options)
    canvas.addEventListener('pointercancel', () => { press = null }, options)
    window.addEventListener('hashchange', () => {
      const target = document.getElementById(location.hash.slice(1))
      if (!target) return
      if (target === root) reset()
      else if (active()) finish(false)
      // Cancel an in-flight native anchor scroll before following history/hash navigation.
      target.scrollIntoView({ behavior: 'instant', block: 'start' })
    }, options)
    window.addEventListener('scroll', () => {
      if (active() && scrollY > root.offsetTop + 12) finish(false)
      if (state === 'complete' && scrollY > root.offsetTop + innerHeight * .4) departed = true
      if (state === 'complete' && departed && scrollY <= root.offsetTop + 2) reset()
    }, { ...options, passive: true })
    motion.addEventListener('change', () => { if (motion.matches && active()) finish() }, options)
    portrait.addEventListener('change', selectSource, options)
    const theme = new MutationObserver(selectSource)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    // Metadata and the first media buffer load after the immediate HTML hero paints.
    const preload = setTimeout(() => { if (!motion.matches) selectSource() }, 300)
    let stopCourt, disposed = false
    const entered = () => { if (state === 'intro') { setState('resting'); resetUntil = performance.now()+300 } }
    root.addEventListener('introduction-complete', entered, options)
    import('./courtyard').then(({mountCourt}) => {
      if (!disposed) stopCourt = mountCourt(surface.current.querySelector('.terrain-view'), root, {introductionOnly:true})
    }).catch(() => { root.style.setProperty('--arrival','1'); entered() })
    setState('intro'); root.dataset.rendered = 'true'; root.dataset.progress = '0.00000'
    return () => {
      disposed = true; stopCourt?.(); document.documentElement.removeAttribute('data-cinematic-handoff'); clearTimeout(preload); clearTimeout(timeout); cancelAnimationFrame(frame); events.abort(); theme.disconnect(); stopName()
      film.pause(); film.removeAttribute('src'); film.load()
    }
  }, [])
  return <section ref={host} id="top" className="courtyard-scroll cinematic-video" data-state="intro" aria-labelledby="landscape-name">
    <div className="landscape courtyard" ref={surface}>
      <canvas className="terrain-view" aria-hidden="true" />
      <div className="site-loader courtyard-loading" aria-live="polite">
        <div className="site-loader__mark">GP</div>
        <div className="site-loader__line"><span /></div>
        <p>Loading portfolio</p>
      </div>
      <video ref={video} muted playsInline preload="auto" aria-hidden="true" />
      <h1 id="landscape-name"><span className="sr-only">Giovanni Peila</span><canvas ref={name} aria-hidden="true" /></h1>
    </div>
  </section>
}
