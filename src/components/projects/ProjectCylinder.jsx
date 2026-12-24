import usePhone from '../../hooks/usePhone'
import InkLife from '../effects/InkLife'
import BrushScript from '../effects/BrushScript'
import { useEffect, useRef, useState } from 'react'
import { sceneStyle } from './scrollTexture'
import PortfolioSelect from '../navigation/PortfolioSelect'
import { GlassButton } from '../liquid-glass/glass-button'
import { mountCylinder } from './projectCylinder'

export default function ProjectCylinder({ projects, onOpen, controller, active, setActive }) {
  const phone = usePhone()
  const canvas = useRef(null), gesture = useRef(null), poster = useRef(null)
  const [ready, setReady] = useState(false)
  const project = projects[active]
  const Arrow = phone ? 'button' : GlassButton

  useEffect(() => {
    if (phone) {
      setReady(false)
      controller.current = {
        choose: setActive,
        advance: direction => setActive(i => (i + direction + projects.length) % projects.length),
      }
      return () => { controller.current = null }
    }
    const wall = mountCylinder(canvas.current, projects, setActive, setReady)
    controller.current = wall
    return () => { wall.dispose(); controller.current = null }
  }, [controller, projects, setActive, phone])

  const open = origin => {
    const rect = !phone && ready ? controller.current.frameFor(active) : poster.current.getBoundingClientRect()
    onOpen(project, origin, { rect, scene: poster.current })
  }
  const start = e => {
    if (e.button !== 0 || !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = { id:e.pointerId, x:e.clientX, y:e.clientY, previous:e.clientX, time:e.timeStamp, moved:false }
    if (!phone) controller.current.begin()
  }
  const move = e => {
    const g = gesture.current
    if (phone) return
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
    if (phone) {
      if (cancelled) return
      const dx = e.clientX-g.x, dy = e.clientY-g.y
      if (Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)) controller.current.advance(dx<0 ? 1 : -1)
      else if (Math.hypot(dx,dy)<9) open(e.currentTarget)
      return
    }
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
    <InkLife scene="pass" />
    <BrushScript name="works" />
    <div className="work-header work-width">
      <h2 id="work-title">{project.category === 'Entrepreneurial experience' ? 'Entrepreneurial Experience' : project.category === 'Professional experience' ? 'Professional Experience' : 'Projects'}</h2>
      <div className="work-tools">
        {phone ? <select className="phone-select" aria-label="Select a project" value={active} onChange={e=>setActive(Number(e.target.value))}>
          {projects.map((p,i)=><option key={p.variant} value={i}>{p.title}</option>)}
        </select> : <PortfolioSelect className="project-glass-chooser" label={<span className="sr-only">Select a project</span>}
          value={String(active)} onValueChange={value=>value!==null&&controller.current.choose(Number(value))}
          options={projects.map((project,index)=>({value:String(index),label:project.title}))}/>}
        <div className="work-arrows">
          <Arrow className="glass-arrow" {...(phone ? {} : {material:"tinted",pull:false,size:"lg"})} type="button" aria-label="Previous project" onClick={()=>controller.current.advance(-1)}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M19 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></Arrow>
          <Arrow className="glass-arrow" {...(phone ? {} : {material:"tinted",pull:false,size:"lg"})} type="button" aria-label="Next project" onClick={()=>controller.current.advance(1)}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></Arrow>
        </div>
      </div>
    </div>
    <div className="work-wall" data-ready={ready} role="group" tabIndex={0}
      aria-roledescription="carousel" aria-label="Project scrolls" aria-describedby="gallery-keys"
      onKeyDown={keys} onPointerDown={start} onPointerMove={move} onPointerUp={end} onLostPointerCapture={end}
      onPointerCancel={end} onPointerLeave={()=>controller.current?.hover?.(-1)}>
      <div className="work-poster scroll-scene" ref={poster} style={sceneStyle(project)} aria-hidden="true" />
      {phone ? <div className="phone-scroll-copy"><strong>{project.title}</strong><p>{project.description}</p></div> : <canvas ref={canvas} aria-hidden="true"/>}
    </div>
    <p className="sr-only" id="gallery-keys">Use left and right arrows to rotate. Press Enter to open the selected project.</p>
    <div className="work-caption work-width">
      <div className="work-selected" key={project.variant}>
        <h3>{project.title}</h3>
        <p className="work-stack">{project.stack.join(' / ')}{project.status && <span> · {project.status}</span>}</p>
      </div>
      <div className="work-summary">
        <p>{project.description}</p>
        <a className="work-link" href={'#project/'+project.variant} onClick={e=>{
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
          e.preventDefault();open(e.currentTarget)
        }}>Click To See More <span className="work-link-text-arrow" aria-hidden="true">↗</span><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" className="work-link-arrow"><path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></a>
      </div>
    </div>
    <span className="sr-only" role="status">{project.title}</span>
  </section>
}
