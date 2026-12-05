import { useLayoutEffect, useRef } from 'react'

// Encode surface normals at the rounded rim. Neutral gray leaves the center unchanged.
export default function NavGlass() {
  const surface = useRef(null)
  const image = useRef(null)
  const sample = useRef(null)
  useLayoutEffect(() => {
    const measure = () => {
      const width = surface.current.clientWidth, height = surface.current.clientHeight
      if (!width || !height) return
      const map = document.createElement('canvas')
      map.width = width
      map.height = height
      const context = map.getContext('2d')
      const pixels = context.createImageData(width, height)
      const radius = height / 2
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const dx = x - Math.max(radius, Math.min(width - radius, x))
          const dy = y + .5 - radius
          const length = Math.hypot(dx, dy)
          const depth = Math.max(0, radius - length)
          // Convex shoulder: a steep outer normal relaxes to a flat center.
          const u = Math.max(0, 1 - depth / Math.min(15, radius))
          const bend = u * (2 - u) / Math.max(1, length)
          const i = (y * width + x) * 4
          pixels.data[i] = 128 - 115 * dx * bend
          pixels.data[i+1] = 128 - 115 * dy * bend
          pixels.data[i+2] = 128
          pixels.data[i+3] = 255
        }
      }
      context.putImageData(pixels, 0, 0)
      image.current.setAttribute('href', map.toDataURL())
    }
    // Gecko can paint a live element as an image. Apply an ordinary SVG
    // filter to that sample when backdrop URL filters do not bend pixels.
    const gecko = CSS.supports('background-image','-moz-element(#top)')
    let frame=0
    const align = () => {
      frame=0
      const lens=surface.current.getBoundingClientRect()
      const sections=document.querySelectorAll('main > section[id],.cinematic-intro > section[id],footer[id]')
      const section=Array.from(sections).findLast(el=>{
        const r=el.getBoundingClientRect()
        return r.top<=lens.top+lens.height/2 && r.bottom>lens.top+lens.height/2
      })
      if(!section)return
      const r=section.getBoundingClientRect()
      const style=sample.current.style
      style.backgroundImage='-moz-element(#'+CSS.escape(section.id)+')'
      style.backgroundSize=r.width+'px '+r.height+'px'
      style.backgroundPosition=(r.left-lens.left)+'px '+(r.top-lens.top)+'px'
    }
    const schedule=()=>{if(gecko && !frame)frame=requestAnimationFrame(align)}
    surface.current.dataset.optics=gecko?'element':'backdrop'
    if(gecko){
      align()
      window.addEventListener('scroll',schedule,{passive:true})
      window.addEventListener('resize',schedule)
      surface.current.closest('header').addEventListener('transitionend',schedule)
    }
    const header=surface.current.closest('header')
    measure()
    const observer = new ResizeObserver(()=>{measure();schedule()})
    observer.observe(surface.current)
    return () => {
      observer.disconnect();cancelAnimationFrame(frame)
      window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule)
      header.removeEventListener('transitionend',schedule)
    }
  }, [])
  return <div className="nav-shell-refraction" ref={surface} aria-hidden="true">
    <div className="nav-optical-sample" ref={sample} /><svg width="0" height="0"><defs><filter id="nav-rim" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feImage ref={image} width="100%" height="100%" preserveAspectRatio="none" result="rim" />
      <feDisplacementMap in="SourceGraphic" in2="rim" scale="40" xChannelSelector="R" yChannelSelector="G" result="warm" />
      <feDisplacementMap in="SourceGraphic" in2="rim" scale="38.8" xChannelSelector="R" yChannelSelector="G" result="cool" />
      <feColorMatrix in="warm" values="1 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="redGreen" />
      <feColorMatrix in="cool" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blue" />
      <feComposite in="redGreen" in2="blue" operator="arithmetic" k2="1" k3="1" />
    </filter></defs></svg>
  </div>
}
