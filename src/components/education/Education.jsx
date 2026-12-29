import BrushScript from '../effects/BrushScript'
import { useLayoutEffect, useRef, useState } from 'react'
import { education } from '../../data/portfolio'
import Coursework from './Coursework'
import './Education.css'

const duration = 4040
// One brush per column. Measure actual line breaks so the nib can follow
// wrapped titles and descriptions without splitting accessible text nodes.
function buildEducation(sheet, done) {
  const origin = sheet.getBoundingClientRect()
  const layer = document.createElement('div')
  layer.className = 'academic__construction'
  layer.setAttribute('aria-hidden', 'true')
  sheet.append(layer)
  const animations = []
  function write(elements, start, end) {
    const brush = document.createElement('div')
    brush.className = 'academic__brush'
    layer.append(brush)
    const lines = []
    for (const element of elements) {
      const box = element.getBoundingClientRect()
      const range = document.createRange()
      range.selectNodeContents(element)
      const rows = element.matches('h2, li, .academic__rule') ? [box] : [...range.getClientRects()]
      for (const [i, row] of rows.entries()) {
        lines.push({ element, box, row, first: i === 0, last: i === rows.length - 1 })
      }
    }
    const weight = ({ row }) => 150 + row.width
    const speed = (end - start) / lines.reduce((sum, line) => sum + weight(line), 0)
    let time = start
    let clips
    const path = []
    function point(t, x, y, angle, opacity) {
      path.push({
        offset: t / duration,
        transform: `translate(${x - origin.left}px,${y - origin.top}px) rotate(${angle}deg)`,
        opacity,
      })
    }
    for (const line of lines) {
      const { row, box, element, first, last } = line
      const y = row.top + row.height * .72
      const top = first ? -5 : row.top - box.top
      const bottom = last ? box.height + 5 : row.bottom - box.top
      const finish = time + weight(line) * speed
      const touch = time + (finish - time) * .22
      if (first) clips = []
      // Everything above this line stays painted while the wet edge advances.
      function stroke(t, x) {
        const edge = x - box.left
        const clipPath = `polygon(-5px -5px, 105% -5px, 105% ${top}px, ${edge}px ${top}px, ${edge}px ${bottom}px, -5px ${bottom}px)`
        clips.push({ offset: (t - start) / (end - start), clipPath })
      }
      point(time, row.left + 4, y - 12, -12, 0)
      point(touch, row.left, y, -6, 1)
      if (!first) stroke(time, row.left - 5)
      stroke(touch, row.left - 5)
      const lift = finish - (finish - time) * .08
      point((touch + lift) / 2, row.left + row.width / 2, y + 2, 1, 1)
      point(lift, row.right, y - 2, 6, 1)
      point(finish, row.right + 4, y - 13, 3, 0)
      stroke(lift, row.right + 5)
      if (!last) clips.at(-1).easing = 'steps(1, end)'
      if (last) {
        clips.unshift({ ...clips[0], offset: 0 })
        clips.push({ ...clips.at(-1), offset: 1 })
        animations.push(element.animate(clips, { delay: start, duration: end - start, fill: 'both' }))
      }
      time = finish
    }
    animations.push(brush.animate(path, { duration, fill: 'both' }))
  }
  write([sheet.querySelector('h2')], 0, 920)
  write(sheet.querySelectorAll('.academic__rule, .academic__date, .academic__record h3, .academic__details p'), 470, 3960)
  write(sheet.querySelectorAll('.coursework h3, .coursework li'), 700, 3750)

  // Cancellation on resize, navigation or explicit interaction also rejects finished.
  Promise.all(animations.map(animation => animation.finished)).then(done, () => {})
  return () => {
    for (const animation of animations) animation.cancel()
    layer.remove()
  }
}

export default function Education() {
  const sheet = useRef(null)
  const [drawing, setDrawing] = useState(false)
  useLayoutEffect(() => {
    const element = sheet.current
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    if (reduce.matches || !element.animate) return
    // Keep the finished layout from flashing before the entrance is prepared.
    element.dataset.revealPending = 'true'
    element.style.visibility = 'hidden'
    let cancel = null, started = false
    function finish() {
      started = true
      setDrawing(false)
      cancel?.()
      cancel = null
      delete element.dataset.revealPending
      element.style.removeProperty('visibility')
    }
    const viewport = new IntersectionObserver(([entry]) => {
      if (started || !entry.isIntersecting) return
      if (reduce.matches) { finish(); return }
      started = true
      setDrawing(true)
      cancel = buildEducation(element, finish)
      delete element.dataset.revealPending
      element.style.removeProperty('visibility')
    }, { rootMargin: '0px' })
    viewport.observe(element)
    function preferences() { if (reduce.matches) finish() }
    function visibility() { if (document.hidden && cancel) finish() }
    function resized() { if (cancel) finish() }
    element.addEventListener('focusin', finish)
    element.addEventListener('pointerdown', finish)
    window.addEventListener('resize', resized)
    reduce.addEventListener('change', preferences)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      cancel?.()
      viewport.disconnect()
      element.removeEventListener('focusin', finish)
      element.removeEventListener('pointerdown', finish)
      window.removeEventListener('resize', resized)
      reduce.removeEventListener('change', preferences)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  return <section id="education" className="academic" aria-labelledby="education-heading">
    {/* Key out the near-neutral paper using both warmth and luminance, then
        dim the remaining original pigment. Unlike a negative image, the
        bamboo faces stay warmer and brighter than their ink bindings. */}
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <filter id="bamboo-paper-cutout" colorInterpolationFilters="sRGB">
        <feColorMatrix values="1 0 0 0 0
                               0 1 0 0 0
                               0 0 1 0 0
                               2.5024 -1.0013 -2.9011 1.4 -.18" />
        <feComponentTransfer>
          <feFuncR type="linear" slope=".48" />
          <feFuncG type="linear" slope=".48" />
          <feFuncB type="linear" slope=".48" />
        </feComponentTransfer>
      </filter>
    </svg>
    <BrushScript name="craft" />
    <div className="academic-width academic__sheet" ref={sheet}>
      <h2 id="education-heading" className="academic-heading">Education</h2>
      <div className="academic__columns">
        <div className="academic__records">
          {education.map(item => <article key={item.school} className="academic__record">
            <div className="academic__rule" aria-hidden="true" />
            <span className="academic__date">{item.date}</span>
            <h3>{item.school}</h3>
            <div className="academic__details">
              <p className="academic__program">{item.program}</p>
              {item.detail && <p>{item.detail}</p>}
              {item.gpa && <p className="academic__gpa">{item.gpa}</p>}
            </div>
          </article>)}
        </div>
        <div className="academic__courses"><Coursework drawing={drawing} /></div>
      </div>
    </div>
  </section>
}
