import { useLayoutEffect, useRef, useState } from 'react'
import { GlassButton } from './liquid-glass/glass-button'
import { experience } from '../data/portfolio'
import './Experience.css'

const clamp = (value, low, high) => Math.max(low, Math.min(high, value))

function drawRibbon(context, width, height, offset, speed, focus, ink, surface) {
  context.clearRect(0, 0, width, height)
  const rows = 9
  const columns = Math.ceil(width / 14) + 18
  const first = Math.floor(offset / 14) - 9
  const mesh = []
  for (let col = 0; col < columns; col++) {
    const world = (first + col) * 14
    const x = world - offset
    const dx = (x - focus) / Math.max(85, width * .23)
    const falloff = Math.exp(-dx * dx * 2)
    const phase = world * .008
    const pinch = 1 - Math.abs(speed) * falloff * .8
    const center = height * .53 + 9 * Math.sin(phase) + speed * falloff * 12
    mesh.push(Array.from({ length: rows }, (_, index) => {
      const u = index / (rows - 1) * 2 - 1
      const thickness = 18 + 9 * Math.sin(phase * .69)
      return [
        x + u * 13 * Math.cos(phase * .65) + speed * falloff * (1 - u * u) * 55,
        center + u * thickness * pinch + (1 - u * u) * 6 * Math.cos(phase),
      ]
    }))
  }
  function trace(points) {
    context.moveTo(...points[0])
    for (let i = 1; i < points.length; i++) context.lineTo(...points[i])
  }
  context.beginPath()
  trace(mesh.map(col => col[0]).concat(mesh.map(col => col[rows - 1]).reverse()))
  context.closePath()
  context.fillStyle = surface
  context.fill()
  context.strokeStyle = ink
  context.lineWidth = .9
  context.globalAlpha = .36
  context.beginPath()
  for (const col of mesh) trace(col)
  for (let row = 1; row < rows - 1; row++) trace(mesh.map(col => col[row]))
  context.stroke()
  context.globalAlpha = .83
  context.beginPath()
  trace(mesh.map(col => col[0]))
  trace(mesh.map(col => col[rows - 1]))
  context.stroke()
  context.globalAlpha = 1
}

export default function Experience() {
  const [selected, setSelected] = useState(0)
  const stage = useRef(null), canvas = useRef(null), track = useRef(null)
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

  useLayoutEffect(() => {
    const drawing=canvas.current, row=track.current, pen=drawing.getContext('2d')
    let frame=0
    function paint() {
      frame=0
      const {width,height}=drawing.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2)
      drawing.width=Math.round(width*dpr); drawing.height=Math.round(height*dpr)
      pen?.setTransform(dpr,0,0,dpr,0,0)
      if(pen) drawRibbon(pen,width,height,row.scrollLeft,0,width/2,getComputedStyle(drawing).color,'transparent')
    }
    function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
    const sizes=new ResizeObserver(schedule);sizes.observe(stage.current)
    const theme=new MutationObserver(schedule);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
    row.addEventListener('scroll',schedule,{passive:true});paint()
    return()=>{cancelAnimationFrame(frame);sizes.disconnect();theme.disconnect();row.removeEventListener('scroll',schedule)}
  },[])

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
          {[-1,1].map(direction=><GlassButton className="glass-arrow" tint={0} pull={false} size="lg" type="button" key={direction} aria-label={direction<0?'Previous experience':'Next experience'} disabled={selected+direction<0||selected+direction>=experience.length} onClick={()=>select(selected+direction)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" style={{transform:direction<0?'rotate(180deg)':undefined}}><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.6"/></svg>
          </GlassButton>)}
        </div>
      </header>
      <div className="career__stage" ref={stage}>
        <canvas ref={canvas} className="career__mesh" aria-hidden="true"/>
        <div className="career__scroller" ref={track} role="tablist" aria-label="Experience timeline"
          onScroll={syncTouchScroll} onPointerDown={start} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
          onClickCapture={event=>{if(suppressClick.current&&event.detail!==0){event.preventDefault();event.stopPropagation();suppressClick.current=false}}}>
          {experience.map((entry,index)=><button key={entry.organization} ref={node=>{eventRefs.current[index]=node}} type="button" role="tab"
            id={`career-tab-${index}`} aria-controls="career-detail" aria-selected={selected===index} tabIndex={selected===index?0:-1}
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
        <div id="career-detail" className="career__detail" role="tabpanel" aria-labelledby={`career-tab-${selected}`} tabIndex="0">
          <div><h3>{item.role}</h3><p className="career__organization">{item.organization}{item.location&&` · ${item.location}`}</p></div>
          <p className="career__description">{item.description}</p>
        </div>
      </div>
    </div>
  </section>
}
