import usePhone from '../../hooks/usePhone'
import InkLife from '../effects/InkLife'
import BrushScript from '../effects/BrushScript'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { sceneStyle } from './scrollTexture'
import { CTA_TEXT, stackText } from './posterLayout'
import PortfolioSelect from '../navigation/PortfolioSelect'
import { mountCylinder } from './projectCylinder'
import './ProjectCylinder.css'

function paintScene(node, project) {
  Object.entries(sceneStyle(project)).forEach(([key,value]) => {
    if (key.startsWith('--')) node.style.setProperty(key,value)
    else node.style[key] = value
  })
}

export default function ProjectCylinder({ projects, onOpen, controller, active, setActive }) {
  const phone = usePhone()
  const canvas = useRef(null), gesture = useRef(null), poster = useRef(null)
  const [ready, setReady] = useState(false)
  const linkPress = useRef(null)
  const previous = useRef(active)
  const link = useRef(null), lastFrame = useRef(null)
  const project = projects[active]

  // The displayed lettering is painted in the active scroll's actual WebGL
  // texture. The native accessible link follows that very same projected UV
  // region. No layout- or viewport-dependent floating CTA.
  const placeLink = useCallback((index, rect) => {
    lastFrame.current = {index, rect}
    if (!link.current) return
    Object.assign(link.current.style, {
      left:rect.left+'px', top:rect.top+'px', width:rect.width+'px', height:rect.height+'px',
    })
    link.current.href='#project/'+projects[index].variant
    link.current.dataset.project=projects[index].variant
    link.current.setAttribute('aria-label', CTA_TEXT+' to view '+projects[index].title)
  }, [projects])
  const bindLink = useCallback(node => {
    link.current=node
    if (node && lastFrame.current) placeLink(lastFrame.current.index,lastFrame.current.rect)
  },[placeLink])

  useEffect(() => {
    if (phone) {
      setReady(false)
      controller.current = {
        choose: index => setActive(index),
        advance: direction => setActive(i => (i + direction + projects.length) % projects.length),
      }
      return () => { controller.current = null }
    }
    const wall = mountCylinder(canvas.current, projects, setActive, setReady, placeLink)
    wall.choose(previous.current, true)
    controller.current = wall
    return () => { wall.dispose(); controller.current = null }
  }, [controller, projects, setActive, phone, placeLink])

  useLayoutEffect(() => {
    const from = previous.current
    previous.current = active
    if (ready || from === active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const paper = poster.current
    const distance = (active - from + projects.length) % projects.length
    const direction = distance <= projects.length / 2 ? 1 : -1
    const timing = {duration: 420, easing: 'cubic-bezier(.42,0,.58,1)'}
    // Only the incoming paper owns visible lettering and interaction.
    // Keep an artwork-only outgoing sheet beneath it for the eased transition;
    // crossfading two text layers over one another makes both unreadable.
    const outgoing = paper.cloneNode(false)
    outgoing.inert = true
    outgoing.setAttribute('aria-hidden','true')
    outgoing.style.pointerEvents = 'none'
    paintScene(outgoing,projects[from])
    paper.before(outgoing)
    const fade = outgoing.animate([{opacity:1,translate:'0px'},{opacity:0,translate:-direction*18+'px'}], timing)
    fade.onfinish = () => outgoing.remove()
    const slide = paper.animate([{opacity:.9,translate:direction*18+'px'},{opacity:1,translate:'0px'}],timing)
    return () => { fade.cancel(); outgoing.remove(); slide.cancel() }
  }, [active, ready, projects])

  const currentIndex = () => !phone && ready ? controller.current?.activeIndex() ?? active : active
  const open = (origin, index = currentIndex()) => {
    const rect = !phone && ready ? controller.current.frameFor(index) : poster.current.getBoundingClientRect()
    // A frame can cross the nearest-poster boundary before React commits.
    // Use the actual target's art even on a fast click during a glide.
    const scene=poster.current.cloneNode(false)
    paintScene(scene,projects[index])
    onOpen(projects[index], origin, { rect, scene })
  }
  const start = e => {
    if (e.target.closest('a')) return
    if (e.button !== 0 || !e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = { id:e.pointerId, x:e.clientX, y:e.clientY, previous:e.clientX, time:e.timeStamp, moved:false }
    if (!phone) controller.current.begin()
  }
  const move = e => {
    const g = gesture.current
    if (phone) {
      if (g && Math.hypot(e.clientX-g.x,e.clientY-g.y)>8) g.moved=true
      return
    }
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
      else if (!g.moved && Math.hypot(dx,dy)<9) open(e.currentTarget)
      return
    }
    controller.current.release(cancelled || e.timeStamp-g.time>90 || !g.moved)
    if (cancelled || g.moved || Math.abs(e.clientY-g.y)>8) return
    const rect = e.currentTarget.getBoundingClientRect()
    const selected=currentIndex()
    const index = ready ? controller.current.hit(e.clientX-rect.left, e.clientY-rect.top) : selected
    if (index === selected) open(e.currentTarget,index)
    else if (index !== null) controller.current.choose(index)
  }
  const keys = e => {
    if (e.target.closest('a')) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') controller.current.advance(e.key === 'ArrowRight' ? 1 : -1)
    else if (e.key === 'Home' || e.key === 'End') controller.current.choose(e.key === 'Home' ? 0 : projects.length-1)
    else if (e.key === 'Enter' || e.key === ' ') open(e.currentTarget)
    else return
    e.preventDefault()
  }
  const action = projected => <a className="work-link poster-action" href={'#project/'+project.variant}
    aria-label={CTA_TEXT+' to view '+project.title} data-project={project.variant} ref={projected ? bindLink : undefined} draggable={false}
    onPointerDown={e=>{ linkPress.current = {point:[e.clientX,e.clientY],index:currentIndex()} }}
    onPointerMove={e=>{
      const point = linkPress.current?.point
      if (point && Math.hypot(e.clientX-point[0],e.clientY-point[1])>8) linkPress.current = null
    }}
    onPointerCancel={()=>{ linkPress.current = null }}
    onClick={e=>{
      if (e.detail && (!linkPress.current || linkPress.current.index !== currentIndex())) { e.preventDefault(); return }
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      open(e.currentTarget)
    }}>{CTA_TEXT}</a>
  return <section id="work" className="project-gallery cylinder-gallery" tabIndex={-1} aria-labelledby="work-title">
    <InkLife scene="pass" />
    <BrushScript name="works" />
    <div className="work-header work-width">
      <h2 id="work-title">{project.category === 'Entrepreneurial experience' ? 'Entrepreneurial Experience' : project.category === 'Professional experience' ? 'Professional Experience' : 'Projects'}</h2>
      <div className="work-tools">
        {phone ? <select className="phone-select" aria-label="Select a project" value={active} onChange={e=>controller.current.choose(Number(e.target.value))}>
          {projects.map((p,i)=><option key={p.variant} value={i}>{p.title}</option>)}
        </select> : <PortfolioSelect className="project-chooser" label={<span className="sr-only">Select a project</span>}
          value={String(active)} onValueChange={value=>value!==null&&controller.current.choose(Number(value))}
          options={projects.map((project,index)=>({value:String(index),label:project.title}))}/>}
        <div className="work-arrows">
          <button className="gallery-arrow" type="button" aria-label="Previous project" onClick={()=>controller.current.advance(-1)}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M19 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></button>
          <button className="gallery-arrow" type="button" aria-label="Next project" onClick={()=>controller.current.advance(1)}><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg></button>
        </div>
      </div>
    </div>
    <div className="work-wall" data-ready={ready} role="group" tabIndex={0}
      aria-roledescription="carousel" aria-label="Project scrolls" aria-describedby="gallery-keys"
      onKeyDown={keys} onPointerDown={start} onPointerMove={move} onPointerUp={end} onLostPointerCapture={end}
      onPointerCancel={end} onPointerLeave={()=>controller.current?.hover?.(-1)}>
      <div className="work-poster scroll-scene" ref={poster} style={sceneStyle(project)} aria-hidden={ready}>
        {!ready && <>
          <div className="poster-copy work-selected">
            <h3>{project.title}</h3>
            <p className="poster-description">{project.description}</p>
            <p className="work-stack">{stackText(project)}</p>
          </div>
          {action(false)}
        </>}
      </div>
      {!phone && <canvas ref={canvas} aria-hidden="true"/>}
      {ready && <>
        <div className="sr-only work-selected">
          <h3>{project.title}</h3>
          <p className="poster-description">{project.description}</p>
          <p className="work-stack">{stackText(project)}</p>
        </div>
        {action(true)}
      </>}
    </div>
    <p className="sr-only" id="gallery-keys">Use left and right arrows to rotate. Press Enter to open the selected project.</p>
    <span className="sr-only" role="status">{project.title}</span>
  </section>
}
