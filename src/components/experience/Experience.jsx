import usePhone from '../../hooks/usePhone'
import { useLayoutEffect, useRef, useState } from 'react'
import { GlassButton } from '../liquid-glass/glass-button'
import { experience } from '../../data/portfolio'
import './Experience.css'
import { Handscroll } from '../effects/InkScenes'

const clamp = (value, low, high) => Math.max(low, Math.min(high, value))

export default function Experience() {
  const phone = usePhone()
  const Arrow = phone ? 'button' : GlassButton
  const [selected, setSelected] = useState(0)
  const track = useRef(null)
  const eventRefs = useRef([]), gesture = useRef(null), suppressClick = useRef(false)
  const item = experience[selected]
  const scrollTimer = useRef(0)
  useLayoutEffect(() => () => clearTimeout(scrollTimer.current), [])
  function syncTouchScroll() {
    if (!matchMedia('(max-width: 899px)').matches || gesture.current) return
    clearTimeout(scrollTimer.current)
    scrollTimer.current = setTimeout(() => {
      const row = track.current
      if (row) {
        const next = clamp(Math.round(row.scrollLeft / row.clientWidth), 0, experience.length - 1)
        setSelected(next)
        // Finish at a complete entry even if the browser interrupts its snap.
        row.scrollTo({left:eventRefs.current[next].offsetLeft, behavior:'instant'})
      }
    }, 120)
  }

  function select(index, focus = false) {
    const next = clamp(index, 0, experience.length - 1)
    setSelected(next)
    const row = track.current, tab = eventRefs.current[next]
    if (row && tab) {
      const left = clamp(tab.offsetLeft - (row.clientWidth-tab.offsetWidth)/2, 0, row.scrollWidth-row.clientWidth)
      row.scrollTo({left, behavior:matchMedia('(max-width: 899px), (prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
      if (focus) tab.focus({preventScroll:true})
    }
  }

  function start(event) {
    if(!event.isPrimary||event.button!==0 || (event.pointerType==='touch' && matchMedia('(max-width: 899px)').matches))return
    suppressClick.current=false
    gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY,left:track.current.scrollLeft,index:selected,dragged:false}
  }
  function move(event) {
    const drag=gesture.current
    if(!drag||drag.id!==event.pointerId)return
    const dx=event.clientX-drag.x
    if(!drag.dragged&&Math.abs(event.clientY-drag.y)>Math.abs(dx)+5){gesture.current=null;return}
    if(!drag.dragged&&Math.abs(dx)<8)return
    drag.dragged=true
    track.current.setPointerCapture(event.pointerId)
    track.current.dataset.scrubbing='true'
    track.current.scrollLeft=drag.left-dx
  }
  function release(event) {
    const drag=gesture.current
    if(!drag||drag.id!==event.pointerId)return
    gesture.current=null
    delete track.current.dataset.scrubbing
    if(track.current.hasPointerCapture(event.pointerId))track.current.releasePointerCapture(event.pointerId)
    if(!drag.dragged)return
    suppressClick.current=true
    if(event.type==='pointercancel'||event.type==='lostpointercapture'){select(drag.index);return}
    const distance=drag.x-event.clientX, width=eventRefs.current[drag.index].offsetWidth
    // A deliberate swipe selects at least one entry; long drags can advance more.
    const steps=Math.abs(distance)<40?0:Math.sign(distance)*Math.max(1,Math.round(Math.abs(distance)/width))
    select(drag.index+steps,true)
  }

  return <section id="experience" className="career career--settled" aria-labelledby="experience-heading">
    <div className="academic-width">
      <header className="career__header">
        <h2 id="experience-heading" className="academic-heading">Experience <span>/ Leadership</span></h2>
        <div className="career__controls">
          {[-1,1].map(direction=><Arrow className="glass-arrow" {...(phone ? {} : {material:"tinted",pull:false,size:"lg"})} type="button" key={direction} aria-label={direction<0?'Previous experience':'Next experience'} disabled={selected+direction<0||selected+direction>=experience.length} onClick={()=>select(selected+direction)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{transform:direction<0?'rotate(180deg)':undefined}}><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>
          </Arrow>)}
        </div>
      </header>
      <div className="career__stage">
        <Handscroll index={selected} count={experience.length} select={select} experienceId={item.id} />
        <div className="career__scroller" ref={track} role="tablist" aria-label="Experience timeline"
          onScroll={syncTouchScroll} onPointerDown={start} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
          onClickCapture={event=>{if(suppressClick.current&&event.detail!==0){event.preventDefault();event.stopPropagation();suppressClick.current=false}}}>
          {experience.map((entry,index)=><button key={entry.id} ref={node=>{eventRefs.current[index]=node}} type="button" role="tab"
            id={`career-tab-${entry.id}`} aria-controls="career-detail" aria-selected={selected===index} tabIndex={selected===index?0:-1}
            className="career__tab" onClick={()=>select(index)} onKeyDown={event=>{
              const next={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:experience.length-1}[event.key]
              if(next!==undefined){event.preventDefault();select(next,true)}
            }}>
            <span className="career__date">{entry.date}</span>
            <span className="career__role">{entry.role}</span>
            <span className="career__organization">{entry.organization}</span>
          </button>)}
        </div>
        <p className="career__position" aria-live="polite">{selected + 1} / {experience.length} · Swipe or use the arrows</p>
        <div id="career-detail" className="career__detail" role="tabpanel" aria-labelledby={`career-tab-${item.id}`} tabIndex="0">
          <div><h3>{item.role}</h3><p className="career__organization">{item.organization}{item.location&&` · ${item.location}`}</p></div>
          <p className="career__description">{item.description}</p>
        </div>
      </div>
    </div>
  </section>
}
