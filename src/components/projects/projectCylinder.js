import { scrollTexture, scrollCTA, loadPaper } from './scrollTexture'
import { projectCTA } from './posterLayout'
const TAU = Math.PI * 2
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const wrap = (v, count) => (v % count + count) % count

// Each scroll occupies a continuous arc. Perspective, surface deformation,
// hit testing and the opening transition share the same cylinder dimensions.
const vertex = `
attribute vec2 uv;
uniform vec2 viewport;
uniform float center, arc, radius, halfHeight, speed, wind;
varying vec2 tex;
varying float facing;
void main() {
  tex=uv;
  float a=center+(uv.x-.5)*arc;
  float sinA=sin(a), cosA=cos(a);
  float k=3.8/(4.8-cosA);
  float x=sinA*radius*k, y=(uv.y-.5)*halfHeight*2.;
  y=(y-radius*.10*(1.-cosA))*k;
  // Pin the cord ends to the common rail even on the receding arcs.
  y=mix(-halfHeight,y,smoothstep(0.,.125,uv.y));
  y+=speed*(uv.x-.5)*sin(uv.y*3.14159)*halfHeight*.055;
  // The rail stays fixed. Displacement increases towards the bottom roller.
  x+=wind*pow(clamp(.5+y/(2.*halfHeight),0.,1.),1.55);
  facing=cosA;
  gl_Position=vec4(x/viewport.x*2.,-y/viewport.y*2.,0.,1.);
}`
const fragment = `
precision mediump float;
uniform sampler2D photo;
uniform sampler2D label;
uniform float activeLabel;
uniform float hasPhoto;
varying vec2 tex;
varying float facing;
void main() {
  if(facing<.20834) discard;
  if(hasPhoto<.5) discard;
  vec4 sampleColor=texture2D(photo,tex);
  vec4 cta=texture2D(label,tex);
  sampleColor.rgb=mix(sampleColor.rgb,cta.rgb,cta.a*activeLabel);
  gl_FragColor=vec4(sampleColor.rgb*sampleColor.a*(.56+.44*facing),sampleColor.a);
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
  const loc = Object.fromEntries(['viewport', 'wind', 'center', 'arc', 'radius', 'halfHeight', 'speed', 'hasPhoto', 'activeLabel'].map(n => [n, gl.getUniformLocation(program, n)]))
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
  const label = gl.createTexture()
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D,label)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]))
  gl.uniform1i(gl.getUniformLocation(program,'photo'),0)
  gl.uniform1i(gl.getUniformLocation(program,'label'),1)
  gl.activeTexture(gl.TEXTURE0)
  const ready = Array(count).fill(false)
  return {
    uploadLabel(img) {
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D,label)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
      gl.activeTexture(gl.TEXTURE0)
    },
    upload(index, img) {
      gl.bindTexture(gl.TEXTURE_2D, textures[index])
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      ready[index] = true
    },
    draw({ width, height, radius, halfHeight, arc, step, position, velocity, wind, windIndex, active }) {
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(loc.viewport, width, height)
      gl.uniform1f(loc.radius, radius)
      gl.uniform1f(loc.halfHeight, halfHeight)
      gl.uniform1f(loc.arc, arc)
      gl.uniform1f(loc.speed, clamp(velocity / 3, -1, 1))
      for (let i=0; i<count; i++) {
        const angle = (i-position)*step
        if (Math.cos(angle) < -.36) continue
        gl.uniform1f(loc.wind, i === windIndex ? wind : 0)
        gl.uniform1f(loc.hasPhoto, ready[i] ? 1 : 0)
        gl.uniform1f(loc.activeLabel, i === active ? 1 : 0)
        gl.uniform1f(loc.center, angle % TAU)
        gl.bindTexture(gl.TEXTURE_2D, textures[i])
        gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 2)
      }
    },
    dispose() {
      textures.forEach(t => gl.deleteTexture(t))
      gl.deleteTexture(label)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

export function mountCylinder(canvas, projects, onSelect, onReady, onFrame = () => {}) {
  const count=projects.length, step=TAU/count, arc=step*.968
  const state={ width:1, height:1, radius:1, halfHeight:1, arc, step, position:0, velocity:0, wind:0, windIndex:null, active:0 }
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let renderer=null, visible=false, disposed=false, selected=0, target=0, frame=0, last=0, dragging=false
  let gust=0, previousX=null
  const paint = () => {
    if (!visible || document.hidden) return
    const nearest=wrap(Math.round(state.position),count)
    state.active=nearest
    renderer?.draw(state)
    canvas.dataset.position=state.position.toFixed(4)
    onFrame(nearest, projectCTA(state, nearest))
    if (nearest !== selected) { selected=nearest; onSelect(nearest) }
  }
  let glide
  const tick = now => {
    frame=0
    if (!visible || document.hidden) return
    const dt=Math.min((now-last)/1000 || .016,.032)
    last=now
    if (gust || state.wind) {
      gust-= (48*state.wind+6.5*gust)*dt
      state.wind=clamp(state.wind+gust*dt,-12,12)
      if (Math.abs(gust)<.25 && Math.abs(state.wind)<.06) state.wind=gust=0
    }
    if (!dragging) {
      if (target === null) {
        state.position+=state.velocity*dt
        state.velocity*=Math.exp(-4.8*dt)
        if (Math.abs(state.velocity)<.48) choose(Math.round(state.position+state.velocity*.12))
      } else if (glide) {
        const t=clamp((now-glide.start)/glide.duration,0,1)
        state.position=glide.from+(target-glide.from)*t*t*(3-2*t)
        if (t===1) { state.position=target; glide=null }
      }
    }
    paint()
    if (!dragging && (target!==state.position || state.velocity!==0 || gust || state.wind)) frame=requestAnimationFrame(tick)
  }
  const wake=() => {
    if (visible && !document.hidden && !frame) { last=performance.now(); frame=requestAnimationFrame(tick) }
  }
  function projectedHit(x,y,wind) {
    const depth=clamp(.5+(y-state.height/2)/(state.halfHeight*2),0,1)
    const dx=(x-state.width/2-wind*depth**1.55)/state.radius
    // Invert x = 3.8 sin(a) / (4.8 - cos(a)) on the visible front arc.
    const k=4.8*dx/Math.hypot(3.8,dx)
    if (Math.abs(k)>1) return null
    const a=Math.asin(k)-Math.atan2(dx,3.8)
    const index=Math.round(state.position+a/step)
    const scale=3.8/(4.8-Math.cos(a))
    const dy=(y-state.height/2)/scale+state.radius*.10*(1-Math.cos(a))
    return Math.abs(dy)<=state.halfHeight && Math.abs((index-state.position)*step-a)<arc/2 ? wrap(index,count) : null
  }
  function hit(x,y) {
    if (state.wind && projectedHit(x,y,state.wind) === state.windIndex) return state.windIndex
    const index = projectedHit(x,y,0)
    return state.wind && index === state.windIndex ? null : index
  }
  function resetWind() {
    previousX = state.windIndex = null
    state.wind = gust = 0
  }
  const choose = (index, immediate=false) => {
    resetWind()
    target=state.position + wrap(index-state.position+count/2,count)-count/2
    target=Math.round(target)
    state.velocity=0
    glide={from:state.position,start:performance.now(),duration:500+100*Math.abs(target-state.position)}
    if (immediate || motion.matches || !renderer || !visible) {
      glide=null
      state.position=target
      state.velocity=0
      selected=wrap(target,count)
      onSelect(selected)
    }
    paint(); wake()
  }
  let stretch = 1, typeBoost = 1, paper, pending, textureFrame
  const upload = wall => {
    if (disposed || renderer !== wall || !paper) return
    cancelAnimationFrame(textureFrame)
    wall.uploadLabel(scrollCTA(stretch, typeBoost))
    let i = 0
    const uploadNext = () => {
      if (disposed || renderer !== wall) return
      wall.upload(i, scrollTexture(projects[i], i, paper, stretch, typeBoost))
      i++
      if (i < projects.length) textureFrame = requestAnimationFrame(uploadNext)
      else {
        onReady(true)
        wake()
      }
    }
    uploadNext()
  }
  const size=() => {
    const rect=canvas.getBoundingClientRect()
    state.width=rect.width
    state.height=rect.height
    state.radius=rect.width*(rect.width<640 ? .78 : .54)
    state.halfHeight=rect.height*.458
    const ratio = Math.round(10 * state.radius * arc * 1.5 / (state.halfHeight * 2)) / 10
    // Keep the paper copy legible when a short viewport compresses its height.
    const boost = Math.round(20 * clamp(560 / Math.max(1,rect.height),1,1.5))/20
    if (ratio > 0 && (ratio !== stretch || boost !== typeBoost)) {
      stretch = ratio
      typeBoost = boost
      clearTimeout(pending)
      const wall = renderer
      if (paper && wall) pending = setTimeout(()=>upload(wall),160)
    }
    const dpr=Math.min(devicePixelRatio || 1,1.5,2304/Math.max(1,rect.width))
    const width = Math.round(rect.width*dpr), height = Math.round(rect.height*dpr)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    paint()
  }
  const initialize=() => {
    if (renderer || disposed) return
    renderer=createWall(canvas,count)
    if (!renderer) return
    const wall = renderer
    loadPaper().then(assets => {
      if (disposed || renderer !== wall) return
      paper = assets
      upload(wall)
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
  const motionChange=() => { if (motion.matches) { choose(Math.round(state.position),true) } }
  const lost=e=>{ e.preventDefault(); stop(); renderer=null; onReady(false) }
  const restored=()=>{ if(visible){initialize();size()} }
  document.addEventListener('visibilitychange',visibility)
  canvas.addEventListener('webglcontextlost',lost)
  canvas.addEventListener('webglcontextrestored',restored)
  motion.addEventListener('change',motionChange)
  return {
    choose,
    advance(direction) { choose((target ?? state.position)+direction) },
    begin() { resetWind();dragging=true;stop();target=null;state.velocity=0;paint() },
    drag(delta, seconds) {
      const distance=-delta/(state.radius*step)
      state.position+=distance
      state.velocity=clamp(distance/Math.max(.009,seconds),-5,5)
      wake()
    },
    release(idle) {
      dragging=false
      if (idle || motion.matches || !renderer) choose(Math.round(state.position),motion.matches || !renderer)
      else wake()
    },
    hover(x,y) {
      if (dragging || motion.matches) return
      const index = x < 0 ? null : hit(x,y)
      if (index !== state.windIndex) {
        resetWind()
        state.windIndex = index
        if (index !== null) gust = x < state.width/2 ? 32 : -32
        wake()
      }
      if (index === null) return
      if (previousX !== null && previousX !== x) {
        gust=clamp(gust+(x-previousX)*.32,-90,90)
        wake()
      }
      previousX=x
    },
    activeIndex() { return wrap(Math.round(state.position),count) },
    hit,
    frameFor(index) {
      choose(index,true)
      const rect=canvas.getBoundingClientRect()
      const scale=3.8/(4.8-Math.cos(arc/2))
      const w=2*Math.sin(arc/2)*state.radius*scale, h=state.halfHeight*2
      return {left:rect.left+(rect.width-w)/2,top:rect.top+(rect.height-h)/2,width:w,height:h}
    },
    dispose() {
      disposed=true;cancelAnimationFrame(textureFrame);clearTimeout(pending);stop();resize.disconnect();view.disconnect()
      motion.removeEventListener('change',motionChange)
      document.removeEventListener('visibilitychange',visibility)
      canvas.removeEventListener('webglcontextlost',lost)
      canvas.removeEventListener('webglcontextrestored',restored)
      renderer?.dispose()
    },
  }
}
