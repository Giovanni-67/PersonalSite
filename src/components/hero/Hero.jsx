import { flushSync } from 'react-dom'
import { environmentUrl } from './environmentUrl'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import CinematicHero from './CinematicHero'
import MountainHero from './MountainHero'
import { mountName } from './courtyardName'
function Courtyard({ onComplete }) {
  const host = useRef(null), scene = useRef(null), name = useRef(null)
  const [state, setState] = useState('idle')
  useEffect(() => {
    let closed = false, failed = false, stop
    const stopName = mountName(name.current, scene.current)
    const update = event => setState(event.detail.state)
    host.current.addEventListener('cinematic-state', update)
    const finish = () => {
      const about = document.getElementById('about')
      onComplete()
      // Keyboard visitors continue at the newly revealed section.
      const heading = about?.querySelector('h2')
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }) }
    }
    host.current.addEventListener('cinematic-complete', finish)
    const rememberIntent = event => {
      if (failed || stop || matchMedia('(prefers-reduced-motion: reduce)').matches || scrollY > innerHeight * .4) return
      const downward = event.type === 'wheel' ? event.deltaY > 5 : ['ArrowDown', 'PageDown', ' '].includes(event.key)
      if (downward && !event.target.closest('button,a,input,select,textarea')) {
        host.current.dataset.pendingTrigger = 'true'
        if (event.cancelable) event.preventDefault()
      }
    }
    window.addEventListener('wheel', rememberIntent, { passive: false })
    window.addEventListener('keydown', rememberIntent)
    // Let the poster, name and navigation paint before decoding the scene.
    const timer = setTimeout(() => import('./courtyard').then(({ mountCourt }) => {
      if (!closed) stop = mountCourt(scene.current, host.current)
    }).catch(() => { if (!closed) { failed = true; setState('unavailable') } }), 250)
    return () => { closed = true; clearTimeout(timer); window.removeEventListener('wheel', rememberIntent); window.removeEventListener('keydown', rememberIntent); host.current?.removeEventListener('cinematic-state', update); host.current?.removeEventListener('cinematic-complete', finish); stop?.(); stopName() }
  }, [])
  return <section ref={host} id="top" className="courtyard-scroll" data-state={state} aria-labelledby="landscape-name">
    <div className="landscape courtyard">
      <picture className="courtyard-poster" aria-hidden="true"><img className="poster-dark" src={environmentUrl('courtyard-dark-poster.webp')} alt="" fetchPriority="high" /><img className="poster-light" src={environmentUrl('courtyard-light-poster.webp')} alt="" /></picture>
      <canvas className="terrain-view" ref={scene} aria-hidden="true" />
      <h1 id="landscape-name"><span className="sr-only">Giovanni Peila</span><canvas ref={name} aria-hidden="true" /></h1>
    </div>
  </section>
}
export default function Hero() {
  const variant = new URLSearchParams(location.search).get('hero')
  const [complete, setComplete] = useState(() =>
    (history.state?.introComplete && performance.getEntriesByType('navigation')[0]?.type === 'back_forward') ||
    /^#(about|work|experience|education|skills|contact|project\/[^/]+)$/.test(location.hash))
  const offset = useRef(null)
  function finish(remaining = 0) {
    offset.current = remaining
    setComplete(true)
  }
  useLayoutEffect(() => {
    if (complete) {
      if (!location.hash && !history.state?.introComplete) {
        history.replaceState({...history.state, introComplete:true}, '', location.href)
      }
      // The native skip link focused About before the intro left the layout.
      if (document.activeElement?.id === 'about') {
        document.activeElement.scrollIntoView({ behavior: 'instant', block: 'start' })
      } else if (offset.current !== null) {
        window.scrollTo({ top: offset.current, behavior: 'instant' })
      }
      return
    }
    // Direct scrollbar moves and reduced-motion scrolling can bypass the film.
    const about = document.getElementById('about')
    function checkPosition() {
      const top = about.getBoundingClientRect().top
      if (top <= 0) finish(-top)
    }
    const skip = document.querySelector('.skip-link[href="#about"]')
    function skipIntro(event) {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
      // Let the native anchor position and focus About in its final layout.
      flushSync(() => setComplete(true))
    }
    skip?.addEventListener('click', skipIntro)
    window.addEventListener('scroll', checkPosition, { passive: true })
    return () => {
      skip?.removeEventListener('click', skipIntro)
      window.removeEventListener('scroll', checkPosition)
    }
  }, [complete])

  // Retire the entire renderer, preserving the page heading and the top anchor.
  if (complete) return <h1 id="top" className="sr-only" data-state="complete">Giovanni Peila</h1>
  return variant === 'mountains' ? <MountainHero /> :
    variant === 'webgl' ? <Courtyard onComplete={finish} /> : <CinematicHero onComplete={finish} />
}
