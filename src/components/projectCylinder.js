const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const wrap = (v, count) => (v % count + count) % count

// Each photograph occupies a continuous arc. Perspective, surface deformation,
// hit testing and the opening transition share the same cylinder dimensions.
const vertex = `
attribute vec2 uv;
uniform vec2 viewport, hover;
uniform float center, arc, radius, halfHeight, speed;
varying vec2 tex;
varying float facing;
void main() {
  tex=uv;
  float a=center+(uv.x-.5)*arc;
  float sinA=sin(a), cosA=cos(a);
  float k=3.8/(4.8-cosA);
  float x=sinA*radius*k, y=(uv.y-.5)*halfHeight*2.;
  float proximity=max(0.,1.-length(vec2(x,y)*k-hover)/(halfHeight*.85));
  y=(y-radius*.10*(1.-cosA))*k;
  y+=speed*(uv.x-.5)*sin(uv.y*3.14159)*halfHeight*.055;
  x+=proximity*proximity*(x-hover.x)*.065;
  y+=proximity*proximity*(y-hover.y)*.065;
  facing=cosA;
  gl_Position=vec4(x/viewport.x*2.,-y/viewport.y*2.,0.,1.);
}`
const fragment = `
precision mediump float;
uniform sampler2D photo;
uniform vec2 crop;
uniform float hasPhoto;
varying vec2 tex;
varying float facing;
void main() {
  if(facing<.20834) discard;
  vec2 st=(tex-.5)*crop+.5;
  vec3 color=vec3(.957,.945,.916);
  if(hasPhoto>.5 && min(st.x,st.y)>=0. && max(st.x,st.y)<=1.) color=texture2D(photo,st).rgb;
  if(hasPhoto<.5) color=vec3(.34);
  color*=.73+.27*facing;
  gl_FragColor=vec4(color,1.);
}`

function createWall(canvas, count) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, depth: false, preserveDrawingBuffer: true, powerPreference: 'low-power' })
  if (!gl) return null
  const program = gl.createProgram()
  const shaders = [vertex, fragment].map((source, i) => {
    const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    return shader
  })
  gl.linkProgram(program)
  shaders.forEach(s => gl.deleteShader(s))
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); return null }
  gl.useProgram(program)
  const loc = Object.fromEntries(['viewport', 'hover', 'center', 'arc', 'radius', 'halfHeight', 'speed', 'crop', 'hasPhoto'].map(n => [n, gl.getUniformLocation(program, n)]))
  const vertices = []
  for (let i = 0; i < 48; i++) for (let j = 0; j < 8; j++) {
    const a=i/48, b=(i+1)/48, c=j/8, d=(j+1)/8
    vertices.push(a,c,b,c,b,d,a,c,b,d,a,d)
  }
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
  const attr = gl.getAttribLocation(program, 'uv')
  gl.enableVertexAttribArray(attr)
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
  const textures = Array.from({length: count}, () => {
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([90,90,90,255]))
    return texture
  })
  const ratios = Array(count).fill(0)
  return {
    upload(index, img) {
      gl.bindTexture(gl.TEXTURE_2D, textures[index])
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      ratios[index] = img.naturalWidth / img.naturalHeight
    },
    draw({ width, height, radius, halfHeight, arc, step, position, velocity, hover, hidden }) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(loc.viewport, width, height)
      gl.uniform2f(loc.hover, ...hover)
      gl.uniform1f(loc.radius, radius)
      gl.uniform1f(loc.halfHeight, halfHeight)
      gl.uniform1f(loc.arc, arc)
      gl.uniform1f(loc.speed, clamp(velocity / 3, -1, 1))
      const aspect = radius * arc / (halfHeight * 2)
      for (let i=0; i<count; i++) {
        const angle = (i-position)*step
        if (Math.cos(angle) < -.36 || i === hidden) continue
        const ratio = ratios[i] || 1
        const sx=aspect/ratio, sy=ratio/aspect
        const fit = i === 0 ? Math.max : Math.min
        gl.uniform2f(loc.crop, fit(1,sx), fit(1,sy))
        gl.uniform1f(loc.hasPhoto, ratios[i] ? 1 : 0)
        gl.uniform1f(loc.center, angle % TAU)
        gl.bindTexture(gl.TEXTURE_2D, textures[i])
        gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 2)
      }
    },
    dispose() {
      textures.forEach(t => gl.deleteTexture(t))
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

export function mountCylinder(canvas, urls, onSelect, onReady) {
  const count=urls.length, step=TAU/count, arc=step*.968
  const state={ width:1, height:1, radius:1, halfHeight:1, arc, step, position:0, velocity:0, hover:[-10000,-10000], hidden:-1 }
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let renderer=null, visible=false, disposed=false, selected=0, target=0, frame=0, last=0, dragging=false
  let images=[]
  const paint = () => {
    if (!visible || document.hidden) return
    renderer?.draw(state)
    canvas.dataset.position=state.position.toFixed(4)
    const nearest=wrap(Math.round(state.position),count)
    if (nearest !== selected) { selected=nearest; onSelect(nearest) }
  }
  const tick = now => {
    frame=0
    if (!visible || document.hidden) return
    const dt=Math.min((now-last)/1000 || .016,.032)
    last=now
    if (!dragging) {
      if (target === null) {
        state.position+=state.velocity*dt
        state.velocity*=Math.exp(-4.8*dt)
        if (Math.abs(state.velocity)<.48) target=Math.round(state.position+state.velocity*.12)
      } else {
        state.velocity+=((target-state.position)*160-state.velocity*24)*dt
        state.position+=state.velocity*dt
        if (Math.abs(target-state.position)<.0005 && Math.abs(state.velocity)<.008) {
          state.position=target; state.velocity=0
        }
      }
    }
    paint()
    if (!dragging && (target!==state.position || state.velocity!==0)) frame=requestAnimationFrame(tick)
  }
  const wake=() => {
    if (visible && !document.hidden && !frame) { last=performance.now(); frame=requestAnimationFrame(tick) }
  }
  const choose = (index, immediate=false) => {
    target=state.position + wrap(index-state.position+count/2,count)-count/2
    target=Math.round(target)
    if (immediate || motion.matches || !renderer || !visible) {
      state.position=target
      state.velocity=0
      selected=wrap(target,count)
      onSelect(selected)
    }
    paint(); wake()
  }
  const size=() => {
    const rect=canvas.getBoundingClientRect()
    state.width=rect.width
    state.height=rect.height
    state.radius=rect.width*(rect.width<640 ? .80 : .575)
    state.halfHeight=rect.height*.458
    const dpr=Math.min(devicePixelRatio || 1,1.75)
    canvas.width=Math.round(rect.width*dpr)
    canvas.height=Math.round(rect.height*dpr)
    paint()
  }
  const initialize=() => {
    if (renderer || disposed) return
    renderer=createWall(canvas,count)
    if (!renderer) return
    images=urls.map((url,i) => {
      const img=new Image()
      img.onload=() => {
        if (disposed || !renderer) return
        renderer.upload(i,img)
        if (i===selected || images[selected]?.complete) onReady(true)
        paint()
      }
      img.src=url
      return img
    })
  }
  const stop=() => { cancelAnimationFrame(frame); frame=0 }
  const resize=new ResizeObserver(size)
  resize.observe(canvas)
  const view=new IntersectionObserver(([entry]) => {
    visible=entry.isIntersecting
    if (visible) { initialize(); size(); wake() } else stop()
  },{rootMargin:'180px'})
  view.observe(canvas)
  const visibility=() => { if (document.hidden) stop(); else { paint(); wake() } }
  const motionChange=() => { if (motion.matches) { state.hover=[-10000,-10000];choose(Math.round(state.position),true) } }
  const lost=e=>{ e.preventDefault(); stop(); renderer=null; images.forEach(i=>{i.onload=null}); onReady(false) }
  const restored=()=>{ if(visible){initialize();size()} }
  document.addEventListener('visibilitychange',visibility)
  canvas.addEventListener('webglcontextlost',lost)
  canvas.addEventListener('webglcontextrestored',restored)
  motion.addEventListener('change',motionChange)
  return {
    choose,
    advance(direction) { choose((target ?? state.position)+direction) },
    begin() { dragging=true;stop();target=null;state.velocity=0 },
    drag(delta, seconds) {
      const distance=-delta/(state.radius*step)
      state.position+=distance
      state.velocity=clamp(distance/Math.max(.009,seconds),-5,5)
      paint()
    },
    release(idle) {
      dragging=false
      if (idle || motion.matches || !renderer) choose(Math.round(state.position),motion.matches || !renderer)
      else wake()
    },
    hover(x,y) { state.hover=motion.matches?[-10000,-10000]:[x-state.width/2,y-state.height/2];paint() },
    hit(x,y) {
      const dx=(x-state.width/2)/state.radius
      // Invert x = 3.8 sin(a) / (4.8 - cos(a)) on the visible front arc.
      const k=4.8*dx/Math.hypot(3.8,dx)
      if (Math.abs(k)>1) return null
      const a=Math.asin(k)-Math.atan2(dx,3.8)
      const index=Math.round(state.position+a/step)
      const scale=3.8/(4.8-Math.cos(a))
      const dy=(y-state.height/2)/scale+state.radius*.10*(1-Math.cos(a))
      return Math.abs(dy)<=state.halfHeight && Math.abs((index-state.position)*step-a)<arc/2 ? wrap(index,count) : null
    },
    frameFor(index) {
      choose(index,true)
      const rect=canvas.getBoundingClientRect()
      const scale=3.8/(4.8-Math.cos(arc/2))
      const w=2*Math.sin(arc/2)*state.radius*scale, h=state.halfHeight*2
      return {left:rect.left+(rect.width-w)/2,top:rect.top+(rect.height-h)/2,width:w,height:h}
    },
    hide(index) { state.hidden=index;paint() },
    dispose() {
      disposed=true;stop();resize.disconnect();view.disconnect()
      motion.removeEventListener('change',motionChange)
      document.removeEventListener('visibilitychange',visibility)
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('webglcontextrestored',restored)
      images.forEach(img=>{img.onload=null})
      renderer?.dispose()
    },
  }
}
