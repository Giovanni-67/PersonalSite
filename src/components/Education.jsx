import { useLayoutEffect, useRef } from 'react'
import { education } from '../data/portfolio'
import Coursework from './Coursework'
import './Education.css'

const duration = 4040
const buildTimeScale = duration / 2540
const easing = 'cubic-bezier(.22,.75,.24,1)'
const hiddenText = 'inset(0 100% 0 0)'
const visibleText = 'inset(0 0% 0 0)'

// Coordinate the editing marks and content in the same local coordinate space.
function buildEducation(sheet, done) {
  const origin = sheet.getBoundingClientRect()
  const heading = sheet.querySelector('h2')
  const records = [...sheet.querySelectorAll('.academic__record')]
  const courses = sheet.querySelector('.coursework')
  const courseTitle = courses.querySelector('h3')
  const courseRows = [...courses.querySelectorAll('li')]
  const layer = document.createElement('div')
  layer.className = 'academic__construction'
  layer.setAttribute('aria-hidden', 'true')
  sheet.append(layer)
  const animations = []

  function bounds(element) {
    const rect = element.getBoundingClientRect()
    return { x: rect.left - origin.left, y: rect.top - origin.top, w: rect.width, h: rect.height }
  }
  function play(element, frames, start, end) {
    const animation = element.animate(frames, { delay: start * buildTimeScale, duration: (end - start) * buildTimeScale, easing, fill: 'both' })
    animations.push(animation)
    return animation
  }
  function write(element, start, end) {
    play(element, [{ clipPath: hiddenText }, { clipPath: 'inset(0 47% 0 0)', offset: .47 }, { clipPath: visibleText }], start, end)
  }
  function place(element, start, end) {
    play(element, [{ clipPath: hiddenText, transform: 'translate(11px, 6px)' }, { clipPath: visibleText, transform: 'translate(0,0)' }], start, end)
  }
  function decorate(className, box, tone) {
    const el = document.createElement('div')
    el.className = className
    Object.assign(el.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px' })
    el.style.setProperty('--agent', tone)
    layer.append(el)
    return el
  }
  function selection(box, start, end, color) {
    const frame = decorate('academic__selection', box, color)
    play(frame, [
      { opacity: 0, clipPath: hiddenText }, { opacity: .95, clipPath: visibleText, offset: .4 },
      { opacity: .95, clipPath: visibleText, offset: .78 }, { opacity: 0, clipPath: visibleText }
    ], start, end)
  }
  function cursor(label, color, stops) {
    const el = document.createElement('div')
    el.className = 'academic__cursor'
    el.style.setProperty('--agent', color)
    const tag = document.createElement('span')
    tag.textContent = label
    el.append(tag)
    layer.append(el)
    const [firstTime, firstX, firstY] = stops[0]
    const [lastStamp, lastX, lastY] = stops.at(-1)
    const positions = [[0, Math.max(0, firstX - 22), Math.max(0, firstY - 20), 0], ...stops, [lastStamp + 165, Math.min(origin.width - 10, lastX + 17), lastY - 14, 0]]
    const end = positions.at(-1)[0]
    const frames = positions.map(([time, x, y, opacity = 1]) => ({
      transform: `translate(${x}px, ${y}px)`, opacity, offset: time / end, easing,
    }))
    // Hold the cursor just outside its first target while other collaborators begin.
    if (firstTime > 150) frames.splice(1, 0, { ...frames[0], offset: (firstTime - 145) / end })
    const animation = el.animate(frames, { duration: end * buildTimeScale, fill: 'both' })
    animations.push(animation)
  }

  const textColor = 'var(--editor-type)'
  const structureColor = 'var(--editor-layout)'
  const coursesColor = 'var(--editor-courses)'
  const alignColor = 'var(--editor-align)'
  const title = bounds(heading)
  selection(title, 75, 790, textColor)
  write(heading, 160, 730)
  const textStops = [[110, title.x, title.y + 4], [190, title.x, title.y + 4], [710, title.x + title.w, title.y + title.h * .8]]
  const layoutStops = []
  const guideStops = []
  records.forEach((record, i) => {
    const start = 260 + i * 450
    const school = record.querySelector('h3')
    const details = record.querySelector('.academic__details')
    const rect = bounds(school)
    selection(rect, start, start + 520, structureColor)
    place(school, start + 90, start + 380)
    place(record.querySelector('.academic__date'), start + 130, start + 430)
    const body = bounds(details)
    write(details, start + 450, start + 850)
    layoutStops.push([start, rect.x + rect.w + 3, rect.y - 4], [start + 100, rect.x + rect.w - 7, rect.y + 5], [start + 315, rect.x + rect.w - 7, rect.y + rect.h - 3])
    textStops.push([start + 510, body.x, body.y + 3], [start + 820, body.x + Math.min(body.w - 15, 190), body.y + 8])
    const divider = record.querySelector('.academic__rule')
    const rule = bounds(divider)
    play(divider, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], start + 60, start + 420)
    guideStops.push([start + 60, rule.x + 2, rule.y], [start + 420, rule.x + rule.w - 6, rule.y])
  })
  cursor('Type', textColor, textStops)
  cursor('Layout', structureColor, layoutStops)
  cursor('Align', alignColor, guideStops)
  const top = bounds(courseTitle)
  selection(top, 280, 790, coursesColor)
  write(courseTitle, 340, 690)
  const courseworkStops = [[290, top.x, top.y], [610, top.x + Math.min(top.w * .6, 175), top.y]]
  courseRows.forEach((row, i) => {
    const start = 760 + i * 117
    const rect = bounds(row)
    place(row, start, start + 360)
    courseworkStops.push([start + 95, rect.x + 3 + (i % 2) * 16, rect.y + 8])
  })
  cursor('Courses', coursesColor, courseworkStops)

  const timer = setTimeout(done, duration)
  return () => {
    clearTimeout(timer)
    for (const animation of animations) animation.cancel()
    layer.remove()
  }
}

export default function Education() {
  const sheet = useRef(null)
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
      cancel?.()
      cancel = null
      delete element.dataset.revealPending
      element.style.removeProperty('visibility')
    }
    const viewport = new IntersectionObserver(([entry]) => {
      if (started || !entry.isIntersecting) return
      if (reduce.matches) { finish(); return }
      started = true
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
      finish(); viewport.disconnect()
      element.removeEventListener('focusin', finish)
      element.removeEventListener('pointerdown', finish)
      window.removeEventListener('resize', resized)
      reduce.removeEventListener('change', preferences)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  return <section id="education" className="academic" aria-labelledby="education-heading">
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
        <div className="academic__courses"><Coursework /></div>
      </div>
    </div>
  </section>
}
