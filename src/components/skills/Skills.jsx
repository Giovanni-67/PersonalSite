import usePhone from '../../hooks/usePhone'
import BrushScript from '../effects/BrushScript'
import PortfolioSelect from '../navigation/PortfolioSelect'
import Lanterns from './Lanterns'
import { useLayoutEffect, useRef, useState } from 'react'
import { projects } from '../../data/portfolio'
import { skillCategories, neighbors, projectId } from './skillNetwork'
import marks from './skillMarks.json'
import './Skills.css'

// SVG artwork from SVG Porn via Iconify Logos (CC0). SQL and VLM are concepts.
const names = skillCategories.slice(0, 3).flatMap((group) => group.items)
function icon(name) {
  const i = names.indexOf(name)
  const [w, h, body] = marks[i] || [
    100,
    100,
    '<text x="50" y="64" text-anchor="middle" font-family="Arial" font-size="42" font-weight="bold" fill="#185898">' +
      ({ Threading: 'TH', Velocity: 'V', Gemini: 'G', JSON: '{ }' }[name] || name.split(' ')[0]) +
      '</text>',
  ]
  return (
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 ' +
        (w || 256) +
        ' ' +
        (h || 256) +
        '">' +
        body +
        '</svg>',
    )
  )
}
const all = { names, icons: names.map(icon) }
const filters = new Map(
  projects.map((p) => {
    const connected = neighbors(projectId(p))
    const interest = (node) => node.category === skillCategories[3].label
    const stack = connected.filter((node) => !interest(node)).map((node) => node.label)
    return [projectId(p), { names: stack, icons: stack.map(icon) }]
  }),
)

const projectOptions = [
  { value: 'all', label: 'All Skills' },
  ...projects.map((p) => ({ value: projectId(p), label: p.title })),
]

// Measure the actual swinging lanterns before changing the layout. Only
// the departing ones need temporary copies, kept outside the tab order.
function capture(stage, next) {
  if (!next || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const origins = new Map()
  const copies = document.createDocumentFragment()
  const rect = stage.getBoundingClientRect()
  for (const lamp of stage.querySelectorAll('.lanterns canvas')) {
    const name = lamp.closest('button').getAttribute('aria-label')
    const box = lamp.getBoundingClientRect()
    if (box.bottom < 0 || box.top > innerHeight) continue
    if (next.names.includes(name)) {
      origins.set(name, box)
    } else {
      const copy = lamp.cloneNode()
      copy.getContext('2d').drawImage(lamp, 0, 0)
      copy.style.cssText = `position:absolute;left:${box.x - rect.x}px;top:${box.y - rect.y}px;width:${box.width}px;pointer-events:none`
      copies.append(copy)
    }
  }
  stage.querySelector('.departures').append(copies)
  return { origins, height: rect.height }
}

function trackDrop(stage, animations) {
  stage.dataset.catching = 'true'
  let finished = false
  const finish = () => {
    if (finished) return
    finished = true
    animations.at(-1).onfinish = null
    stage.style.minHeight = ''
    delete stage.dataset.catching
    stage.querySelector('.departures').replaceChildren()
    for (const a of animations) a.cancel()
  }
  animations.at(-1).onfinish = finish
  return finish
}

function catchLanterns(stage, { origins, height }) {
  const rail = stage.querySelector('.project-cord')
  const field = stage.querySelector('.lanterns')
  const rect = stage.getBoundingClientRect()
  const animations = []
  const clearance = Math.max(80, innerHeight - rect.top - field.offsetHeight - 20)
  const departures = stage.querySelector('.departures')
  const release = departures.childElementCount ? 235 : 0
  for (const [i, lamp] of Array.from(departures.children).entries()) {
    animations.push(
      lamp.animate(
        [
          {},
          {
            transform: `translate(${28 * Math.sin(i)}px,${innerHeight + 150}px) rotate(${i % 2 ? -95 : 110}deg)`,
          },
        ],
        { duration: 190, delay: Math.min(i, 6) * 7, easing: 'cubic-bezier(.45,0,.95,.5)', fill: 'forwards' },
      ),
    )
  }
  const incoming = [...field.querySelectorAll('canvas')].map((lamp) => {
    const button = lamp.closest('button')
    const from = origins.get(button.getAttribute('aria-label'))
    const to = lamp.getBoundingClientRect()
    return {
      button,
      dx: from ? from.x - to.x : 0,
      dy: from ? from.y - to.y : -to.bottom,
      existing: !!from,
      scale: from ? from.width / to.width : 1,
    }
  })
  // A low hook must still be visible on short screens. Project-only marks
  // enter from above while the departing lanterns are still falling.
  const low = Math.min(clearance, Math.max(140, ...incoming.map((l) => l.dy + 65)))
  const timing = { duration: 465, delay: release, fill: 'backwards' }
  const rebound = [
    { transform: `translateY(${low + 13}px)`, offset: 0.45, easing: 'ease-out' },
    { transform: `translateY(${low - 9}px)`, offset: 0.54, easing: 'ease-in-out' },
    { transform: 'none' },
  ]
  animations.push(
    rail.animate(
      [
        { transform: `translateY(${low}px) scaleX(0)`, opacity: 0 },
        { transform: `translateY(${low}px)`, opacity: 1, offset: 0.34 },
        ...rebound,
      ],
      timing,
    ),
  )
  for (const { button, dx, dy, scale, existing } of incoming) {
    animations.push(
      button.animate(
        [
          { transform: `translate(${dx}px,${dy}px) scale(${scale})`, easing: 'cubic-bezier(.46,0,.84,.52)' },
          ...rebound,
        ],
        existing ? timing : { ...timing, delay: 0, duration: timing.duration + release },
      ),
    )
  }
  stage.style.minHeight = Math.max(height, low + field.offsetHeight + 90) + 'px'
  return trackDrop(stage, animations)
}

export default function Skills() {
  const phone = usePhone()
  const stage = useRef(null)
  const [snapshot, setSnapshot] = useState(null)
  const stopDrop = useRef()
  const [project, setProject] = useState('')
  const [selected, select] = useState(null)
  const [list, setList] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const group = filters.get(project) || all
  const info = selected ? neighbors(selected).filter((n) => n.project) : []
  const rows = project ? [{ label: 'Technologies', items: group.names }] : skillCategories
  function change(nextList, id = project) {
    if (nextList === list && id === project) return
    const root = stage.current
    // Finish any interrupted grouping before measuring the next set. Otherwise
    // cleanup of the old animations also removes the new departing canvases.
    stopDrop.current?.()
    // A selection near the viewport edge can leave the entire cord below
    // the fold. Bring it into view before measuring the departing lanterns.
    const top = root.getBoundingClientRect().top
    if (top > innerHeight - 240 || top < 0) {
      root.closest('#skills').scrollIntoView({ block: 'start', behavior: 'instant' })
    }
    // Only regroup when changing the filter. View changes reuse the live lanterns.
    setSnapshot(!phone && !list && id !== project ? capture(root, filters.get(id) || all) : null)
    setProject(id)
    setList(nextList)
    select(null)
  }
  useLayoutEffect(() => {
    stage.current.querySelector('.cord-window').scrollLeft = 0
  }, [project])
  useLayoutEffect(() => {
    const root = stage.current

    if (snapshot && project) {
      const finish = catchLanterns(root, snapshot)
      if (!finish) return
      stopDrop.current = finish
      const reduce = matchMedia('(prefers-reduced-motion: reduce)')
      reduce.addEventListener('change', finish)
      return () => {
        stopDrop.current = null
        reduce.removeEventListener('change', finish)
        finish()
      }
    }
  }, [project, snapshot])
  return (
    <section id="skills" className="skill-section" aria-labelledby="skills-heading">
      <BrushScript name="craft" />
      <div className="skill-section__inner">
        <div className="skill-section__header">
          <h2 id="skills-heading">Skills</h2>
          <div className="skill-views">
            <button aria-pressed={!list} onClick={() => change(false)}>
              Lanterns
            </button>
            <button aria-pressed={list} onClick={() => change(true)}>
              List
            </button>
            {phone ? <select aria-label="Skills by project" className="phone-select" value={project || 'all'}
              onChange={e=>change(list,e.target.value==='all' ? '' : e.target.value)}>
              {projectOptions.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
            </select> : <PortfolioSelect
              className="project-glass-chooser skill-chooser"
              label={<span className="sr-only">Skills by project</span>}
              value={project || 'all'}
              onValueChange={(value) => value && change(list, value === 'all' ? '' : value)}
              options={projectOptions}
            />}
          </div>
        </div>
        <div className="gravity-stage" data-paper="true" ref={stage} data-filtered={!!project} style={{'--phone-rows':Math.ceil(group.names.length/3),'--phone-cols':Math.min(3,group.names.length)}}>
          <div className="departures" aria-hidden="true" />
          <div className="skill-inventory" inert={!list}>
            {rows.map((row) => (
              <div key={row.label} className="skill-inventory__row">
                <h3>{row.label}</h3>
                <div className="mark-list">
                  {row.items.map((name) => {
                    const i = group.names.indexOf(name)
                    return i < 0 ? (
                      <span key={name}>{name}</span>
                    ) : (
                      <button key={name} onClick={() => select(name)}>
                        <img alt="" src={group.icons[i]} />
                        {name}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="cord-window">
            <Lanterns
              icons={group.icons}
              names={group.names}
              selected={selected}
              select={select}
              list={list}
              filtered={!!project}
              returning={group === all && !list ? snapshot?.origins : null}
            />
          </div>
        </div>
        {selected && (
          <output>
            {[selected, ...info.map((node) => node.label)].join(' · ')}
          </output>
        )}
      </div>
    </section>
  )
}
