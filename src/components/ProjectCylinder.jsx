import { useEffect, useRef, useState } from 'react'
import { photoUrl, studyFor } from '../data/projectStudies'
import { GlassSelect } from './liquid-glass/glass-select'
import { GlassButton } from './liquid-glass/glass-button'
import { mountCylinder } from './projectCylinder'

export default function ProjectCylinder({ projects, onOpen, controller, active, setActive }) {
  const canvas = useRef(null), gesture = useRef(null), photo = useRef(null)
  const [ready, setReady] = useState(false)
  const project = projects[active]

  useEffect(() => {
    const wall = mountCylinder(canvas.current, projects.map(p => photoUrl(p, true)), setActive, setReady)
    controller.current = wall
    return () => { wall.dispose(); controller.current = null }
  }, [controller, projects, setActive])

  const open = origin => {
    const rect = ready ? controller.current.frameFor(active) : photo.current.getBoundingClientRect()
    onOpen(project, origin, { rect, image: photo.current, hide: hidden => {
      controller.current?.hide(hidden ? active : -1)
      if (photo.current) photo.current.style.visibility = hidden ? 'hidden' : ''
    } })
  }
  const start = e => {
    if (e.button !== 0 || !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = { id:e.pointerId, x:e.clientX, y:e.clientY, previous:e.clientX, time:e.timeStamp, moved:false }
    controller.current.begin()
  }
  const move = e => {
    const g = gesture.current
    if (!g) {
      if (e.pointerType !== 'touch') {
        const rect = e.currentTarget.getBoundingClientRect()
        controller.current.hover(e.clientX-rect.left, e.clientY-rect.top)
      }
      return
    }
    if (g.id !== e.pointerId || (!g.moved && Math.abs(e.clientX-g.x)<5)) return
    g.moved = true
    controller.current.drag(e.clientX-g.previous, (e.timeStamp-g.time)/1000)
    g.previous=e.clientX
    g.time=e.timeStamp
  }
  const end = e => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    gesture.current=null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    const cancelled = e.type !== 'pointerup'
    controller.current.release(cancelled || e.timeStamp-g.time>90 || !g.moved)
    if (cancelled || g.moved || Math.abs(e.clientY-g.y)>8) return
    const rect = e.currentTarget.getBoundingClientRect()
    const index = ready ? controller.current.hit(e.clientX-rect.left, e.clientY-rect.top) : active
    if (index === active) open(e.currentTarget)
    else if (index !== null) controller.current.choose(index)
  }
  const keys = e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') controller.current.advance(e.key === 'ArrowRight' ? 1 : -1)
    else if (e.key === 'Home' || e.key === 'End') controller.current.choose(e.key === 'Home' ? 0 : projects.length-1)
    else if (e.key === 'Enter' || e.key === ' ') open(e.currentTarget)
    else return
    e.preventDefault()
  }
  return <section id="work" className="project-gallery cylinder-gallery" tabIndex={-1} aria-labelledby="work-title">
    <div className="work-header work-width">
      <h2 id="work-title">{project.category === 'Entrepreneurial experience' ? 'Entrepreneurial Experience' : project.category === 'Professional experience' ? 'Professional Experience' : 'Projects'}</h2>
      <div className="work-tools">
        <GlassSelect className="project-glass-chooser" tempo="quick" label={<span className="sr-only">Select a project</span>}
          value={String(active)} onValueChange={value=>value!==null&&controller.current.choose(Number(value))}
          options={projects.map((project,index)=>({value:String(index),label:project.title}))}/>
        <div className="work-arrows">
          <GlassButton className="glass-arrow" tint={0} pull={false} size="lg" type="button" aria-label="Previous project" onClick={()=>controller.current.advance(-1)}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M19 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></GlassButton>
          <GlassButton className="glass-arrow" tint={0} pull={false} size="lg" type="button" aria-label="Next project" onClick={()=>controller.current.advance(1)}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></GlassButton>
        </div>
      </div>
    </div>
    <div className="work-wall" data-ready={ready} role="group" tabIndex={0}
      aria-roledescription="carousel" aria-label="Project photographs" aria-describedby="gallery-keys"
      onKeyDown={keys} onPointerDown={start} onPointerMove={move} onPointerUp={end} onLostPointerCapture={end}
      onPointerCancel={end} onPointerLeave={()=>controller.current?.hover(-10000,-10000)}>
      <img className="work-poster" ref={photo} src={photoUrl(project,true)} loading="lazy" draggable={false}
        style={{ objectFit: project.variant==='newton'?'contain':'cover' }} alt={studyFor(project).alt}/>
      <canvas ref={canvas} aria-hidden="true"/>
    </div>
    <p className="sr-only" id="gallery-keys">Use left and right arrows to rotate. Press Enter to open the selected project.</p>
    <div className="work-caption work-width">
      <div className="work-selected" key={project.variant}>
        <h3>{project.title}</h3>
        <p className="work-stack">{project.stack.join(' / ')}{project.status && <span>{project.status}</span>}</p>
      </div>
      <div className="work-summary">
        <p>{project.description}</p>
        <a className="work-link" href={'#project/'+project.variant} onClick={e=>{
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
          e.preventDefault();open(e.currentTarget)
        }}>Click to see more <span className="work-link-text-arrow" aria-hidden="true">↗</span><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" className="work-link-arrow"><path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></a>
      </div>
    </div>
    <span className="sr-only" role="status">{project.title}</span>
  </section>
}
