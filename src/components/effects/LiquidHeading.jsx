import { useEffect, useRef } from 'react'

// A neutral displacement map leaves the page stationary outside the curved lens.
export default function LiquidHeading() {
  const heading=useRef(null), map=useRef(null), displacement=useRef(null)
  useEffect(()=>{
    const el=heading.current, motion=matchMedia('(prefers-reduced-motion: reduce)')
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=80
    const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(80,80)
    for(let y=0;y<80;y++) for(let x=0;x<80;x++){
      const dx=(x-39.5)/40,dy=(y-39.5)/40,r=Math.hypot(dx,dy)
      const weight=2*Math.max(0,1-r)**1.5
      pixels.data.set([128+210*dx*weight,128+210*dy*weight,128,255],(y*80+x)*4)
    }
    ctx.putImageData(pixels,0,0);map.current.setAttribute('href',canvas.toDataURL())
    let frame=0,x=0,y=0,tx=0,ty=0,power=0,target=0
    function draw(){
      frame=0;x+=(tx-x)*.35;y+=(ty-y)*.35;power+=(target-power)*.22
      map.current.setAttribute('x',x-90);map.current.setAttribute('y',y-90)
      displacement.current.setAttribute('scale',power.toFixed(2))
      if(Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(target-power)>.1)frame=requestAnimationFrame(draw)
      else if(!target)el.style.filter=''
    }
    function move(e){
      if(motion.matches || matchMedia('(max-width: 899px)').matches)return
      const r=el.getBoundingClientRect()
      tx=e.clientX-r.left;ty=e.clientY-r.top
      if(!target){x=tx;y=ty}
      target=e.buttons?110:64
      el.style.filter='url(#contact-lens)'
      if(!frame)frame=requestAnimationFrame(draw)
    }
    function leave(){target=0;if(!frame)frame=requestAnimationFrame(draw)}
    el.addEventListener('pointermove',move);el.addEventListener('pointerdown',move);el.addEventListener('pointerleave',leave);el.addEventListener('pointerup',leave)
    return ()=>{cancelAnimationFrame(frame);el.removeEventListener('pointermove',move);el.removeEventListener('pointerdown',move);el.removeEventListener('pointerleave',leave);el.removeEventListener('pointerup',leave)}
  },[])
  return <><svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}><defs>
    <filter id="contact-lens" colorInterpolationFilters="sRGB" primitiveUnits="userSpaceOnUse">
      <feFlood floodColor="#808080" result="neutral"/><feImage ref={map} width="180" height="180" result="lens"/>
      <feMerge><feMergeNode in="neutral"/><feMergeNode in="lens"/></feMerge>
      <feDisplacementMap ref={displacement} in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G"/>
    </filter></defs></svg><h2 ref={heading} id="contact-title">Let’s connect</h2></>
}
