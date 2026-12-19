import { useEffect, useId, useRef } from 'react'

// Centerlines follow the individual marks in the two ink silhouettes.
const strokes = {
  works: [
    'M40 6Q40 25 6 56', 'M29 40L26 99',
    'M69 5Q73 21 35 56', 'M61 36L104 27', 'M65 35L63 101',
    'M68 55L96 49', 'M67 73L102 68',
    'M39 125L44 152', 'M39 128L78 121L68 145', 'M43 148L76 143',
    'M9 163L19 198', 'M12 170L46 161L37 188', 'M17 191L46 184',
    'M57 161L61 201', 'M57 166L98 154L83 193', 'M60 195L94 190',
  ],
  craft: [
    'M4 42L47 29', 'M27 7Q37 7 27 94L8 79', 'M6 70L49 41',
    'M43 34L100 23', 'M69 4Q78 10 66 53',
    'M44 55L88 46Q68 81 31 98', 'M51 59Q82 88 108 91',
    'M17 122L34 141', 'M8 148L26 162', 'M7 183L18 196L39 148',
    'M39 145L94 134', 'M65 118Q77 118 65 161', 'M32 167L107 155',
    'M63 164Q64 174 40 199L92 188', 'M76 175L99 208',
  ],
}

export default function BrushScript({ name }) {
  const id = useId()
  const ref = useRef(null)
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      ref.current.dataset.writing = ''
      observer.disconnect()
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return (
    <svg ref={ref} className="brush-script" viewBox="0 0 110 210" aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="110" height="210">
        <g fill="none" stroke="white" strokeWidth="23" strokeLinejoin="round">
          {strokes[name].map((d, i) => (
            <path key={d} d={d} pathLength="1" style={{ animationDelay: i * 112 + 'ms' }} />
          ))}
        </g>
      </mask>
      <image href={import.meta.env.BASE_URL + 'assets/ink/' + name + '.svg'}
        width="110" height="210" mask={`url(#${id})`} />
    </svg>
  )
}
