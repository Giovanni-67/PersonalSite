import { capture, animateChange } from './skillFilterMotion'
import usePhone from '../../hooks/usePhone'
import BrushScript from '../effects/BrushScript'
import PortfolioSelect from '../navigation/PortfolioSelect'
import Lantern from './Lanterns'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { listedSourceSkills, visibleSkillGroups, evidenceFor, interests, projectOptions } from './skillPresentation'
import marks from './skillMarks.json'
import './Skills.css'

// Keep original source atlas indices. A combined badge contains the actual
// HTML and CSS marks, not an invented replacement brand or missing skill.
function mark(name) {
  const i=listedSourceSkills.indexOf(name)
  const [w,h,body]=marks[i] || [100,100,
    '<text x="50" y="64" text-anchor="middle" font-family="Arial" font-size="42" font-weight="bold" fill="#185898">'+
    ({Threading:'TH',Velocity:'V',Gemini:'G',JSON:'{ }','TCP sockets':'TCP'}[name]||name.split(' ')[0])+'</text>']
  return {w:w||256,h:h||256,body}
}
function icon(item) {
  const m=item.members.map(mark)
  const svg=m.length===1
    ? '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 '+m[0].w+' '+m[0].h+'">'+m[0].body+'</svg>'
    : '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">'+
      m.map(({w,h,body},i)=>'<svg x="'+(5+i*125)+'" y="30" width="121" height="196" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>').join('')+'</svg>'
  return 'data:image/svg+xml,'+encodeURIComponent(svg)
}

// One paper slip in the selected row. Its intrinsic grid track opens and
// closes smoothly, so neighboring labels remain genuinely visible and usable.
function Evidence({item,index,count,exiting,onExit}) {
  const {note,links}=evidenceFor(item)
  return <div className="skill-paper-shell" data-phase={exiting?'exit':'enter'}
    onTransitionEnd={event=>{if(exiting&&event.target===event.currentTarget&&event.propertyName==='grid-template-rows')onExit()}}>
    <div className="skill-paper-fold">
      <aside id={exiting?undefined:'skill-evidence'} className="skill-proof skill-evidence"
        aria-live={exiting?undefined:'polite'} aria-hidden={exiting?true:undefined} inert={exiting}
        aria-label={item.name+' project evidence'}
        style={{'--anchor-position':((index+.5)/count*100)+'%'}}>
        <strong>{item.name}</strong>
        <p>{note}</p>
        {links.length>0&&<ul>{links.map(({project,label})=>
          <li key={project.variant}><a href={'#project/'+project.variant}>{label}</a></li>
        )}</ul>}
      </aside>
    </div>
  </div>
}

function columnsFor(width) {
  if(width>=885)return 8
  if(width>=600)return 5
  return 3
}
function lanesOf(items,count) {
  return Array.from({length:Math.ceil(items.length/count)},(_,i)=>items.slice(i*count,(i+1)*count))
}

export default function Skills() {
  const phone=usePhone()
  const root=useRef(null), activeButtons=useRef(new Map()), pendingAnchor=useRef(null), motionAnchor=useRef(null)
  const [project,setProject]=useState('all')
  const [{selected,outgoing},setEvidence]=useState({selected:null,outgoing:null})
  function setSelected(next) {
    const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
    setEvidence(previous=>({
      selected:typeof next==='function'?next(previous.selected):next,
      outgoing:reduce?null:previous.selected
    }))
  }
  function finishExit(name) {
    setEvidence(previous=>previous.outgoing===name?{...previous,outgoing:null}:previous)
  }
  useEffect(()=>{
    if(!outgoing)return
    const timer=setTimeout(()=>finishExit(outgoing),320)
    return ()=>clearTimeout(timer)
  },[outgoing])
  function rememberMotion(name) {
    const rect=activeButtons.current.get(name)?.getBoundingClientRect()
    motionAnchor.current=rect&&rect.bottom>0&&rect.top<innerHeight
      ? {name,top:rect.top,until:performance.now()+650}:null
  }
  function closeEvidence() {
    rememberMotion(selected)
    activeButtons.current.get(selected)?.focus({preventScroll:true})
    setSelected(null)
  }
  const [list,setList]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [columns,setColumns]=useState(()=>columnsFor(Math.min(innerWidth*.88,1640)))
  const groups=useMemo(()=>visibleSkillGroups(project),[project])
  useLayoutEffect(()=>{
    const element=root.current
    const section=element.closest('#skills')
    let artOffset=0, lastScroll=scrollY, adjustedScroll=null
    const movePaint=delta=>{
      artOffset+=delta
      section.style.setProperty('--skill-art-offset',artOffset+'px')
    }
    const measure=()=>{
      setColumns(columnsFor(element.clientWidth))
      // The layout observer runs after grid-track interpolation and before
      // paint. Compensate only a still-owned, explicitly activated control.
      // This preserves its viewport position throughout the paper's motion,
      // rather than jumping at the final frame or scrolling on a timer.
      const anchor=motionAnchor.current
      if(!anchor)return
      if(performance.now()>anchor.until){motionAnchor.current=null;return}
      const node=activeButtons.current.get(anchor.name)
      if(!node?.isConnected)return
      const delta=node.getBoundingClientRect().top-anchor.top
      if(Math.abs(delta)>.5){
        node.dispatchEvent(new Event('portfolio:skills-anchor-adjust',{bubbles:true}))
        const before=scrollY
        window.scrollBy({top:delta,left:0,behavior:'instant'})
        // An intentional layout-anchor correction is not a user scroll.
        // Keep the painted bamboo and its mist at the same viewport point.
        const moved=scrollY-before
        if(moved){
          adjustedScroll=scrollY;lastScroll=scrollY;movePaint(moved)
        }
      }
    }
    const layout=new ResizeObserver(measure);measure();layout.observe(element)
    // Opposite folds can cancel out the overall height change.
    const watchLanes=()=>element.querySelectorAll('.skill-lane').forEach(lane=>layout.observe(lane))
    watchLanes()
    const lanes=new MutationObserver(watchLanes)
    lanes.observe(element,{childList:true,subtree:true})
    // The user owns every new scroll/focus/navigation gesture. No late
    // correction is allowed after interruption; the card may finish folding.
    const cancel=()=>{motionAnchor.current=null}
    const scrollingKey=event=>{
      if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Tab'].includes(event.key))cancel()
    }
    const pointerDown=event=>{
      cancel()
      const button=event.target.closest?.('#skills .skill-lantern,#skills .skill-list-item')
      // A second lantern can be pressed while the first card is still
      // opening. Anchor at the real pointer-down position, before release.
      if(button&&event.button===0&&event.isPrimary&&event.pointerType==='mouse')
        rememberMotion(button.getAttribute('aria-label'))
    }
    window.addEventListener('pointerdown',pointerDown,{capture:true,passive:true})
    for(const type of ['wheel','touchstart','touchmove','resize'])window.addEventListener(type,cancel,{passive:true})
    window.addEventListener('keydown',scrollingKey)
    const onScroll=()=>{
      const current=scrollY, delta=current-lastScroll
      lastScroll=current
      if(adjustedScroll===current){adjustedScroll=null;return}
      adjustedScroll=null
      const bounds=section.getBoundingClientRect()
      if(bounds.bottom<=0||bounds.top>=innerHeight){if(artOffset)movePaint(-artOffset);return}
      // Ordinary physical scrolling naturally moves the artwork, gradually
      // paying back any prior local compensation without a separate snap.
      if(motionAnchor.current&&performance.now()>motionAnchor.current.until)motionAnchor.current=null
      if(delta&&artOffset&&!motionAnchor.current){
        movePaint(-Math.sign(artOffset)*Math.min(Math.abs(artOffset),Math.abs(delta)*.35))
      }
    }
    window.addEventListener('scroll',onScroll,{passive:true})
    const live=new IntersectionObserver(([e])=>section.toggleAttribute('data-lantern-visible',e.isIntersecting))
    live.observe(element)
    return ()=>{
      lanes.disconnect();layout.disconnect();live.disconnect();section.removeAttribute('data-lantern-visible')
      window.removeEventListener('pointerdown',pointerDown,true)
      for(const type of ['wheel','touchstart','touchmove','resize'])window.removeEventListener(type,cancel)
      window.removeEventListener('keydown',scrollingKey)
      window.removeEventListener('scroll',onScroll)
      section.style.removeProperty('--skill-art-offset')
    }
  },[])
  // View/filter changes are genuine inventory changes. Preserve the persistent
  // initiating control; paper animation separately anchors the actual lantern.

  function rememberAnchor(getElement) {
    const node=getElement()
    const rect=node?.getBoundingClientRect()
    pendingAnchor.current=rect && rect.bottom>0 && rect.top<innerHeight
      ? {getElement,top:rect.top} : null
  }
  useLayoutEffect(()=>{
    const anchor=pendingAnchor.current
    pendingAnchor.current=null
    if(!anchor)return
    const node=anchor.getElement()
    if(!node?.isConnected)return
    const delta=node.getBoundingClientRect().top-anchor.top
    if(Math.abs(delta)>.5){
      // If we just arrived via section navigation, its short post-arrival
      // scroll correction must not undo this deliberate local anchor change.
      node.dispatchEvent(new Event('portfolio:skills-anchor-adjust',{bubbles:true}))
      window.scrollBy({top:delta,left:0,behavior:'instant'})
    }
  })
  function viewControl(next) {
    return root.current.closest('#skills').querySelectorAll('.skill-views > button')[next?1:0]
  }
  const flight=useRef(null), pending=useRef(null)
  function release() {
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    pending.current=reduced?null:capture(root.current,list)
    flight.current?.()
  }
  useLayoutEffect(()=>{
    if(pending.current)flight.current=animateChange(root.current,pending.current,list)
    pending.current=null
  },[project,list])
  useLayoutEffect(()=>()=>flight.current?.(),[])
  function changeView(next) {
    if(next===list)return
    motionAnchor.current=null
    release()
    rememberAnchor(()=>viewControl(next))
    // Same selected identity, no hidden second interactive tree.
    if(outgoing)setEvidence({selected,outgoing:null})
    setList(next)
  }
  function changeProject(value) {
    if(!value||value===project)return
    motionAnchor.current=null
    release()
    rememberAnchor(()=>root.current.closest('#skills').querySelector('.skill-views select,.skill-views .portfolio-trigger'))
    const next=visibleSkillGroups(value)
    if(!next.some(g=>g.items.some(item=>item.name===selected)))
      setEvidence({selected:null,outgoing:null})
    else if(outgoing)setEvidence({selected,outgoing:null})
    setProject(value)
  }
  function dismiss(event) {
    // Project detail / native picker handle their own dismissal.
    if(event.key!=='Escape'||!selected||event.defaultPrevented||event.target.closest('[role=combobox],[role=listbox],select'))return
    event.preventDefault()
    closeEvidence()
  }
  const buttonRef=name=>node=>{if(node)activeButtons.current.set(name,node);else activeButtons.current.delete(name)}
  const choose=(name,event)=>{
    const pressed=motionAnchor.current
    if(event?.detail&&pressed?.name===name&&performance.now()<pressed.until)
      pressed.until=performance.now()+650
    else rememberMotion(name)
    setSelected(previous=>previous===name?null:name)
  }
  return <section id="skills" className="skill-section skill-grouped" aria-labelledby="skills-heading" onKeyDown={dismiss}>
    <BrushScript name="craft" />
    <div className="skill-section__inner">
      <header className="skill-section__header">
        <h2 id="skills-heading">Skills</h2>
        <div className="skill-views">
          <button type="button" aria-pressed={!list} onClick={()=>changeView(false)}>Lanterns</button>
          <button type="button" aria-pressed={list} onClick={()=>changeView(true)}>List</button>
          {phone ? <select aria-label="Skills by project" className="phone-select" value={project} onChange={e=>changeProject(e.target.value)}>
            {projectOptions.map(item=><option key={item.value} value={item.value}>{item.label}</option>)}
          </select> : <PortfolioSelect className="project-chooser skill-chooser" label={<span className="sr-only">Skills by project</span>}
              value={project} onValueChange={changeProject} options={projectOptions} popupClassName="skill-options"/>}
        </div>
      </header>
      <div ref={root} className="skill-groups" style={{'--lane-limit':columns}} data-view={list?'list':'lanterns'} data-project-filter={project}>
        {groups.map((group,groupIndex)=><section key={group.label} className="skill-group" aria-labelledby={'skill-group-'+groupIndex}>
          <h3 id={'skill-group-'+groupIndex} className="skill-group-heading">{group.label}</h3>
          {lanesOf(group.items,columns).map((lane,laneIndex)=>{
            return <div className="skill-lane" key={laneIndex}>
              <div className={list?'skill-list-lane':'skill-lantern-lane'} style={{'--slots':lane.length}}>
                {!list&&<svg aria-hidden="true" className="skill-gold-cord" viewBox="0 0 1000 16" preserveAspectRatio="none">
                  <path d="M1 3 Q500 19 999 3" fill="none" stroke="currentColor" strokeWidth="1.55" vectorEffect="non-scaling-stroke"/>
                </svg>}
                {lane.map((item,index)=>list
                  ? <button type="button" key={item.name} ref={buttonRef(item.name)} className="skill-list-item"
                      aria-label={item.name} aria-pressed={selected===item.name} aria-controls={selected===item.name?'skill-evidence':undefined}
                      onClick={event=>choose(item.name,event)}><img src={icon(item)} alt="" /><span>{item.name}</span></button>
                  : <Lantern key={item.name} item={item} icon={icon(item)} index={index} count={lane.length}
                      buttonRef={buttonRef(item.name)} selected={selected===item.name} hasEvidence={selected===item.name} select={event=>choose(item.name,event)}/>)}
              </div>
              {lane.map((item,index)=> (item.name===selected||item.name===outgoing) &&
                <Evidence key={item.name} item={item} index={index} count={lane.length}
                  exiting={item.name===outgoing} onExit={()=>finishExit(item.name)}/>)}
            </div>
          })}
        </section>)}
        {list&&project==='all'&&<section className="skill-group skill-interests" aria-labelledby="skill-interests-heading">
          <h3 id="skill-interests-heading" className="skill-group-heading">{interests.label}</h3>
          <ul>{interests.items.map(item=><li key={item}>{item}</li>)}</ul>
        </section>}
      </div>
    </div>
  </section>
}
