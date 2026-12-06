import { useRef, useState } from 'react'
import { courses } from '../data/portfolio'

export default function Coursework() {
  const pointerFocus = useRef(false)
  const [expanded, setExpanded] = useState(null)

  return <section className="coursework" aria-labelledby="coursework-title">
    <h3 id="coursework-title" className="mono-label">Relevant coursework</h3>
    <ul>{courses.map((course) => {
      const isExpanded = expanded === course.code
      return <li key={course.code} onPointerEnter={event => { if (event.pointerType === "mouse") setExpanded(course.code) }} onPointerLeave={event => { if (event.pointerType === "mouse") setExpanded(null) }}>
        <button type="button" onPointerDown={() => { pointerFocus.current = true }} onPointerCancel={() => { pointerFocus.current = false }} onBlur={() => { pointerFocus.current = false }} onFocus={() => { if (!pointerFocus.current) setExpanded(course.code) }} aria-expanded={isExpanded} onClick={() => { pointerFocus.current = false; setExpanded(isExpanded ? null : course.code) }}>
          <span>{course.code}</span><span>{course.title}</span>
        </button>
        <div aria-hidden={!isExpanded} className={isExpanded ? 'coursework__summary coursework__summary--open' : 'coursework__summary'}><p>{course.summary}{course.sourceNote && <><br /><small>{course.sourceNote}</small></>}{isExpanded && course.source && <><br /><a href={course.source} target="_blank" rel="noreferrer">{course.sourceLabel} <span aria-hidden="true">↗</span></a></>}</p></div>
      </li>
    })}</ul>
  </section>
}
