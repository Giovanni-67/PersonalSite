import { useLayoutEffect, useRef } from 'react'

export default function AboutReveal({ children }) {
  const section = useRef(null)
  useLayoutEffect(() => {
    const root = section.current
    const court = root.previousElementSibling
    const viewport = court?.querySelector('.courtyard')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function measure() {
      frame = 0
      const top = root.getBoundingClientRect().top
      if (viewport) {
        root.style.setProperty('--handoff', 1)
        root.toggleAttribute('data-emerging', top < innerHeight)
      }
      const progress = motion.matches ? 1 : Math.max(0, Math.min(1, (innerHeight * .94 - top) / (innerHeight * .76)))
      root.style.setProperty('--opening', progress)
      root.toggleAttribute('data-open', progress === 1)
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(measure) }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    motion.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      motion.removeEventListener('change', schedule)
    }
  }, [])
  return <section ref={section} id="about" className="section section--about" tabIndex={-1} aria-labelledby="about-heading"><div className="about-aperture">{children}</div></section>
}
