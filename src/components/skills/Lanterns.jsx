import { useLayoutEffect, useRef } from 'react'

const silk = new Image()
silk.src = import.meta.env.BASE_URL + 'assets/ink/silk.webp'

// Project the mark across the curved paper and let the ribs and fibers
// modulate the pigment. Keep the original brand colors for recognition.
function paint(canvas, image, paired) {
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(silk, 0, 0, 512, 464)
  // Keep the silk grain and gold borders, with the mark on a pale roundel.
  ctx.globalCompositeOperation = 'source-atop'
  const red = ctx.createLinearGradient(0, 124, 0, 326)
  red.addColorStop(0, '#aa0b10e8')
  red.addColorStop(.32, '#ea2922dd')
  red.addColorStop(.72, '#c20d16ef')
  red.addColorStop(1, '#890817ec')
  ctx.fillStyle = red
  ctx.beginPath()
  ctx.moveTo(64, 134)
  ctx.quadraticCurveTo(256, 118, 448, 134)
  ctx.lineTo(480, 144)
  ctx.lineTo(480, 320)
  ctx.quadraticCurveTo(256, 331, 32, 320)
  ctx.lineTo(32, 144)
  ctx.fill()
  ctx.strokeStyle = '#f5c769'
  ctx.lineWidth = 4
  for (const rib of [-1, -.66, -.33, .33, .66, 1]) {
    ctx.beginPath()
    ctx.moveTo(256 + rib * 148, 125)
    ctx.bezierCurveTo(256 + rib * 222, 180, 256 + rib * 222, 268, 256 + rib * 148, 324)
    ctx.stroke()
  }
  ctx.fillStyle = '#fff2cf'
  ctx.beginPath()
  ctx.arc(256, 224, 96, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 0.99
  if(paired)ctx.drawImage(image,162,147,188,154)
  else for (let i = 0; i < 128; i++) {
    const angle = (i - 64) / 101
    const h = 126 * Math.cos(angle * 0.49)
    ctx.drawImage(image, i * 2, 0, 2, 256, 256 + Math.sin(angle) * 112, 224 - h / 2, 2, h)
  }
  ctx.globalCompositeOperation = 'source-over'
  ctx.globalAlpha = 1
}
export default function Lantern({ icon, item, selected, hasEvidence, select, buttonRef, index, count }) {
  const canvas=useRef(null)
  const pointer=useRef(null), pivot=useRef(null), dragged=useRef(false)
  useLayoutEffect(()=>{
    const target=canvas.current, image=new Image()
    let cancelled=false
    image.src=icon
    Promise.all([silk.decode(),image.decode()]).then(()=>{
      if(!cancelled&&target.isConnected){paint(target,image,item.members.length>1);target.dataset.painted='true'}
    }).catch(()=>{
      if(!cancelled&&target.isConnected&&silk.naturalWidth)target.getContext('2d').drawImage(silk,0,0,512,464)
    })
    return ()=>{cancelled=true}
  },[icon])
  const position=(index+.5)/count
  return <button type="button" ref={buttonRef} className="skill-lantern" aria-label={item.name}
    aria-pressed={selected} aria-controls={hasEvidence?'skill-evidence':undefined}
    style={{'--sag':(4*position*(1-position)*8)+'px','--swing-delay':(-index*.8)+'s'}}
    onPointerDown={event=>{
      pointer.current=[event.clientX,event.clientY];dragged.current=false
      if(event.pointerType==='mouse'&&event.button===0)event.currentTarget.setPointerCapture(event.pointerId)
    }}
    onPointerMove={event=>{
      if(event.pointerType!=='mouse'||!pointer.current||!event.currentTarget.hasPointerCapture(event.pointerId)||
         matchMedia('(prefers-reduced-motion: reduce)').matches)return
      const dx=event.clientX-pointer.current[0]
      if(Math.abs(dx)<8&&!dragged.current)return
      dragged.current=true
      pivot.current.dataset.dragging='true'
      pivot.current.style.setProperty('--drag-angle',Math.max(-32,Math.min(32,-dx*.34))+'deg')
    }}
    onLostPointerCapture={()=>{
      if(pivot.current){delete pivot.current.dataset.dragging;pivot.current.style.removeProperty('--drag-angle')}
    }}
    onPointerCancel={()=>{pointer.current=null;dragged.current=false}}
    onClick={event=>{
      // Native vertical touch scrolling and deliberate mouse drags don't activate.
      const start=pointer.current;pointer.current=null
      if(!event.detail||(!dragged.current&&(!start||Math.hypot(event.clientX-start[0],event.clientY-start[1])<10)))select(event)
    }}>
    <span ref={pivot} className="skill-lantern-pivot" aria-hidden="true"><i className="skill-lantern-thread"/><canvas ref={canvas} width="512" height="464"/></span>
    <span className="skill-lantern-label">{item.name}</span>
  </button>
}
