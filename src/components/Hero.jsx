import { useEffect, useRef } from 'react'
import MountainHero from './MountainHero'
import { mountName } from './courtyardName'

function Courtyard() {
  const host = useRef(null), scene = useRef(null), name = useRef(null)
  useEffect(() => {
    let closed = false, stop
    const stopName = mountName(name.current, scene.current)
    import('./courtyard').then(({ mountCourt }) => {
      if (!closed) stop = mountCourt(scene.current, host.current)
    }).catch(() => host.current?.style.setProperty('--arrival', '1'))
    return () => { closed = true; stop?.(); stopName() }
  }, [])
  return <section ref={host} id="top" className="courtyard-scroll" aria-labelledby="landscape-name">
    <div className="landscape courtyard">
      <canvas className="terrain-view" ref={scene} aria-hidden="true" />
      <h1 id="landscape-name"><span className="sr-only">Giovanni Peila</span><canvas ref={name} aria-hidden="true" /></h1>
    </div>
  </section>
}

export default function Hero() {
  return new URLSearchParams(location.search).get('hero') === 'mountains' ? <MountainHero /> : <Courtyard />
}
