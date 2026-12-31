import usePhone from '../../hooks/usePhone'
import { sceneStyle } from './scrollTexture'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { photoUrl, studyFor } from '../../data/projectStudies'
import './ProjectArchitecture.css'

function DownArrow() {
  return <span aria-hidden="true"><svg width="16" height="18" viewBox="0 0 16 18"><path d="M8 1V16M2 10L8 16L14 10" fill="none" stroke="currentColor" strokeWidth="1.5"/></svg></span>
}

// Keep diagram poses independent of the explanation, including when a visitor
// changes their mind halfway through a spring or uses reduced motion.
function usePlateMotion(stage, focus, spread, rotation, view) {
  const poses = useRef(null)
  // Center the absolute cards before the first paint, including view changes.
  useLayoutEffect(() => {
    const elements = [...stage.current.querySelectorAll('.architecture-plate')]
    if (view === 'read') {
      elements.forEach(element => { element.style.transform = 'none' })
      return
    }
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const rearLayers = elements.map((_, i) => i).filter(i => i !== focus)
    const goals = elements.map((_, i) => {
      if (focus === i) return [0,0,38,0,0,1]
      if (focus !== null) {
        // Give both remaining cards an exposed edge, including the middle card.
        const side = rearLayers.indexOf(i) === 0 ? -1 : 1
        const offset = Math.max(82, stage.current.clientHeight * .27)
        return [side * -26, side * offset, -16, rotation.y, rotation.x, .8]
      }
      const level = 1-i
      const scale = spread/100
      return [
        level*scale*55, level*-scale*81, level*(16+scale*24),
        rotation.y, rotation.x, focus===null ? 1 : .8,
      ]
    })
    if (!poses.current) poses.current = goals.map(values=>({values:[...values],velocity:values.map(()=>0)}))
    let frame=0, last=performance.now()
    function tick(now) {
      const dt = Math.min(.032,(now-last)/1000)
      last = now
      let moving = false
      for (let i=0;i<elements.length;i++) {
        const {values,velocity} = poses.current[i]
        for (let j=0;j<values.length;j++) {
          const d = goals[i][j]-values[j]
          if (reduce.matches || (Math.abs(d)<.008 && Math.abs(velocity[j])<.08)) {
            values[j]=goals[i][j]; velocity[j]=0
          } else {
            moving=true; velocity[j]+=(d*180-velocity[j]*24)*dt; values[j]+=velocity[j]*dt
          }
        }
        const [x,y,z,rx,ry,s] = values
        // Keep the front card inside the dialog as phone widths change.
        elements[i].style.transform = `translate(-50%,-50%) translate3d(clamp(-7vw, ${x}px, 7vw), ${y}px, ${z}px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`
      }
      if (moving) frame=requestAnimationFrame(tick)
    }
    tick(last)
    return () => cancelAnimationFrame(frame)
  },[stage,focus,spread,rotation,view])
}

function Architecture({ study, project, next }) {
  const [spread,setSpread]=useState(84), [focus,setFocus]=useState(null)
  const phone = usePhone()
  const [preferredView,setView]=useState('3d')
  const view = phone ? 'read' : preferredView
  const [rotation,setRotation]=useState({x:0,y:0})
  const [sample,setSample]=useState(0), [step,setStep]=useState(-1), [run,setRun]=useState(0)
  const stage=useRef(null), gesture=useRef(null), skipClick=useRef(false)
  const example=study.examples[sample]
  usePlateMotion(stage,focus,spread,rotation,view)
  useEffect(()=>{
    if (!run) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {setStep(2);return}
    setStep(0)
    const timers=[1,2].map(i=>setTimeout(()=>setStep(i),i*650))
    return ()=>timers.forEach(clearTimeout)
  },[run])
  const pointDown=e=>{
    if (view !== '3d') return
    if (!e.isPrimary || e.button!==0) return
    skipClick.current=false
    gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,rotation,spread,layer:Boolean(e.target.closest('.architecture-plate'))}
  }
  const pointMove=e=>{
    const drag=gesture.current
    if (!drag || drag.id!==e.pointerId) return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if (!skipClick.current && Math.hypot(dx,dy)<6) return
    skipClick.current=true
    e.currentTarget.setPointerCapture(e.pointerId)
    setFocus(null)
    setRotation({x:Math.max(-30,Math.min(30,drag.rotation.x+dx*.18)),y:Math.max(-18,Math.min(16,drag.rotation.y+(drag.layer?0:dy*.12)))})
    if (drag.layer) setSpread(Math.max(0,Math.min(100,Math.round(drag.spread-dy*.45))))
  }
  const pointEnd=e=>{
    gesture.current=null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
  }
  const select=i=>{ setFocus(current=>current===i?null:i) }
  return <section className="architecture" aria-labelledby="architecture-heading">
    <div className="architecture-intro"><h3 id="architecture-heading" tabIndex={-1}>Inside The Project</h3>{!phone && <><p>Select a layer to bring it forward and highlight its explanation, or switch to Read Layers to see the full list.</p>
      <div className="architecture-view-controls" role="group" aria-label="Layer display">
        <button type="button" aria-pressed={view==='read'} onClick={()=>setView('read')}>Read Layers</button>
        <button type="button" aria-pressed={view==='3d'} onClick={()=>setView('3d')}>3D View</button>
      </div></>}
    </div>
    <div className="architecture-layout">
      <div className="architecture-assembly">
        <div className="architecture-stage" ref={stage} data-view={view} data-focused={focus!==null} aria-label={view==='read'?'Project layers':'Exploded architecture diagram'}
          onPointerDown={pointDown} onPointerMove={pointMove} onPointerUp={pointEnd} onPointerCancel={pointEnd} onLostPointerCapture={pointEnd}>
          {study.layers.map(([name],i)=><button key={name} type="button" className="architecture-plate"
            style={{zIndex:focus===i?8:3-i}} data-focused={focus===i} data-lit={step===i}
            aria-label={'Inspect '+name} aria-pressed={focus===i}
            onClick={e=>{if(e.detail===0 || !skipClick.current) select(i)}}>
            <span className="plate-name">{name}</span>
            {view==='3d' && <span className="plate-inspect">Click To Inspect</span>}
            <span className="plate-content">
              <span className="plate-caption">{example.steps[i][0]}</span>
              <strong className={'plate-value plate-value--'+project.variant}>{example.steps[i][1]}</strong>
            </span>
          </button>)}
        </div>
        {view==='3d' && <><p className="architecture-view-help">Drag to rotate. Click a card or a named layer to bring it forward.</p><div className="architecture-controls">
          <label>Separation<input aria-label="Layer separation" type="range" min="0" max="100" value={spread} onChange={e=>{setFocus(null);setSpread(Number(e.target.value))}}/></label>
          <button type="button" onClick={()=>{setFocus(null);setSpread(84);setRotation({x:0,y:0})}}>Reset View</button>
        </div></>}
      </div>
      <div className="architecture-notes">
        <ol className="layer-list">{study.layers.map(([name,meaning],i)=><li key={name} data-focused={focus===i} data-lit={step===i}>
          <button type="button" onClick={()=>select(i)} aria-pressed={focus===i}>{name}</button>
          <p>{meaning}</p>
        </li>)}</ol>
      </div>
    </div>
    <div className="architecture-example">
      <h4>{project.variant==='rewind'?'Verified Replay Illustration':'Local Simulation'}</h4>
      <div className="simulation-controls">
        <label>{study.question}
          <select value={sample} onChange={e=>{setSample(Number(e.target.value));setRun(0);setStep(-1)}}>{study.examples.map((ex,i)=><option key={ex.name} value={i}>{ex.name}</option>)}</select>
        </label>
        <button type="button" className="study-action" onClick={()=>{setFocus(null);setRun(r=>r+1)}}>{study.action}</button>
      </div>
      <ol className="example-flow" aria-label="Example data flow" aria-live="polite">
        {example.steps.map(([label,result],i)=><li key={label} data-reached={step>=i}><span>{label}</span><b>{step>=i?result:'—'}</b></li>)}
      </ol>
    </div>
    {next}
  </section>
}

function goToHeading(id) {
  const heading = document.getElementById(id)
  const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  heading.focus({ preventScroll: true })
  if (id === 'detail-title') heading.closest('dialog').scrollTo({ top: 0, behavior })
  else heading.scrollIntoView({ behavior, block: 'start' })
}

function StudyBar({ onClose, lastTitle }) {
  const bar = useRef(null)
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    const dialog = bar.current.closest('dialog')
    const layers = dialog.querySelector('#architecture-heading')
    const notes = dialog.querySelector('#case-title')
    function markSection() {
      const threshold = Math.max(bar.current.offsetHeight + 24, dialog.clientHeight * .3)
      // Short final sections may never reach the top of a tall screen.
      const atEnd = dialog.scrollTop + dialog.clientHeight >= dialog.scrollHeight - 2
      if (atEnd || notes.getBoundingClientRect().top <= threshold) setCurrent(2)
      else setCurrent(layers.getBoundingClientRect().top <= threshold ? 1 : 0)
    }
    const resize = new ResizeObserver(markSection)
    resize.observe(dialog)
    resize.observe(dialog.querySelector('.study-detail'))
    dialog.addEventListener('scroll', markSection)
    markSection()
    return () => {
      resize.disconnect()
      dialog.removeEventListener('scroll', markSection)
    }
  }, [])
  return <header className="study-bar" ref={bar}>
    <button className="detail-close" onClick={onClose} autoFocus>Back To Projects</button>
    <nav aria-label="Project sections">
      {[
        ['detail-title', 'Overview'],
        ['architecture-heading', 'Layers'],
        ['case-title', lastTitle],
      ].map(([id, label], index) => (
        <button key={id} onClick={() => goToHeading(id)} aria-current={current === index ? 'location' : undefined}>
          <span aria-hidden="true">0{index + 1}</span>{label}
        </button>
      ))}
    </nav>
  </header>
}

const contributions = {
  newton: 'Handwriting recognition and algebra verification',
  exam: 'Full-stack development and database migration',
  minecraft: 'Java gameplay balancing',
  slo: 'Opportunity search and matching',
  rewind: 'Privacy-First Bug Reproduction & Regression Testing',
  redis: 'TCP server and persistence',
}

export default function ProjectArchitecture({ project, onClose }) {
  const study=studyFor(project)
  const lastTitle = {newton: 'Case Study', minecraft: 'Professional Experience'}[project.variant] || 'Project Details'
  return <>
    <div className="study-landscape" aria-hidden="true">
      <div className="scroll-scene" style={sceneStyle(project)} />
    </div>
    <StudyBar onClose={onClose} lastTitle={lastTitle} />
    <div className="project-detail study-detail">
      <div className="study-hero">
        <div className="study-title">
          <h2 id="detail-title" tabIndex={-1}>{project.title}</h2>
          {project.status && <p className="study-context">{project.status}</p>}
          <p className="work-stack">{project.stack.join(' / ')}</p>
          <p className="study-description">{study.overview}</p>
          {project.context && <p className="study-context">{project.context}</p>}
          <p className="study-choice"><strong>{contributions[project.variant]}</strong><br />{study.decision}</p>
          {(project.url || study.source) && <div className="study-links">
            {project.url && <a className="work-link" href={project.url} target="_blank" rel="noreferrer">Try {project.variant === 'newton' ? 'Newton' : project.title}</a>}
            {study.source && <a className="work-link" href={study.source} target="_blank" rel="noreferrer">Source Code</a>}
          </div>}
          <button className="study-scroll-cue" onClick={() => goToHeading('architecture-heading')}>Learn More <DownArrow /></button>
        </div>
        {project.variant === 'newton' && <figure className="detail-image study-photo photo-newton">
          <img src={photoUrl(project)} alt={study.alt}/>
        </figure>}
      </div>
      <Architecture study={study} project={project} next={
        <button className="study-scroll-cue" onClick={() => goToHeading('case-title')}>
          Continue To {lastTitle} <DownArrow />
        </button>
      } />
      <section className="case-notes" aria-labelledby="case-title">
        <h3 id="case-title" tabIndex={-1}>{lastTitle}</h3>
        <div className="case-content">
          <div className="case-item"><h4>{project.variant==='minecraft'?'Context':'Problem'}</h4>
            {project.variant==='newton' && <p>Y Combinator’s <a href="https://www.ycombinator.com/rfs/" target="_blank" rel="noreferrer">“The Primer”</a> describes a personal AI tutor for every student. Newton explores one moment when that could help. A student can point to the line where they got stuck long before they can explain the mistake.</p>}
            <p>{study.problem}</p>
            <p>{study.example}</p>
          </div>
          <div className="case-item"><h4>{project.variant==='rewind'?'Engineering Contributions':project.variant==='minecraft'?'Contributions':'Project Work'}</h4><ul>{project.details.map(d=><li key={d}>{d}</li>)}</ul>{study.roadmap && <><h4>Next Architecture</h4><p>{study.roadmap}</p></>}</div>
        </div>
      </section>
    </div>
  </>
}
