import * as THREE from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

const noise = new ImprovedNoise()
function elevation(x, z) {
  const channel = x - 3 * Math.sin(z * .09)
  const flank = 1 - Math.exp(-channel * channel / 120)
  let ridge = 0, amplitude = 1, frequency = .077
  for (let octave = 0; octave < 5; octave++) {
    const n = noise.noise(x * frequency, z * frequency, 4.7)
    ridge += amplitude * (1 - Math.sqrt(n*n+.003)) ** 3
    amplitude *= .44
    frequency *= 2.09
  }
  return (.6 + flank * 6) * ridge + 1.4 * noise.noise(x * .12, z * .1, 9)
}

export function mountLandscape(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(48, 1, .2, 190)
  // A low-resolution atmospheric texture sits behind the ridges. The broad
  // horizontal bands follow the same light direction as the mountain faces.
  const haze = document.createElement('canvas')
  haze.width = 320
  haze.height = 140
  const sky = haze.getContext('2d')
  const field = sky.createImageData(haze.width, haze.height)
  for (let y=0; y<haze.height; y++) {
    for (let x=0; x<haze.width; x++) {
      const u=x/haze.width, v=y/haze.height
      const drift=noise.noise(u*3.4,v*8,3)
      const vapor=drift+.38*noise.noise(u*8+drift,v*22,11)
      const i=(x+y*haze.width)*4
      field.data.set([142,142,142,Math.max(0,85+vapor*190)*Math.exp(-((v-.44)**2)/.09)],i)
    }
  }
  sky.putImageData(field,0,0)
  canvas.style.backgroundImage='url('+haze.toDataURL()+')'
  canvas.style.backgroundSize='100% 100%'
  const grid = new THREE.PlaneGeometry(152, 130, 310, 265)
  grid.rotateX(-Math.PI / 2)
  grid.translate(0, 0, -29)
  const positions = grid.attributes.position
  for (let i = 0; i < positions.count; i++) positions.setY(i, elevation(positions.getX(i), positions.getZ(i)))
  grid.computeVertexNormals()
  const uniforms = { lightMode: { value: 0 }, clock: { value: 0 }, impact: { value: new THREE.Vector3(0,0,-100) }, hoverSpot: {value:new THREE.Vector3(999,999,0)} }
  const material = new THREE.ShaderMaterial({ uniforms,
    vertexShader: `
    varying vec3 surfaceNormal; varying vec3 loc; varying float depth; varying float slope;
    uniform vec3 impact, hoverSpot; uniform float clock;
    void main() {
      surfaceNormal=normal; loc=position; float d=distance(loc.xz,impact.xy); float age=clock-impact.z;
      float ring=exp(-pow((d-age*9.)/1.2,2.))*exp(-age*1.35);
      loc.y+=ring*.85 + hoverSpot.z*exp(-dot(loc.xz-hoverSpot.xy,loc.xz-hoverSpot.xy)*.32); slope=normal.y; vec4 eye=modelViewMatrix*vec4(loc,1.);
      depth=-eye.z; gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `
    varying vec3 surfaceNormal; varying vec3 loc; varying float depth; varying float slope; uniform float lightMode;
    void main() {
      vec2 cell=loc.xz*3.75+vec2(sin(loc.z*.55),sin(loc.x*.4))*.22;
      vec2 line=abs(fract(cell-.5)-.5)/max(fwidth(cell),vec2(.001));
      float wire=1.-smoothstep(.12,1.1,min(line.x,line.y));
      vec3 n=normalize(surfaceNormal);
      float sun=dot(n,normalize(vec3(-.82,.48,-.30)));
      float diffuse=smoothstep(-.38,.83,sun);
      float crest=smoothstep(.54,.94,sun)*smoothstep(2.,9.,loc.y);
      float basin=exp(-max(loc.y,0.)*.32);
      float grain=sin(loc.z*9.+loc.x*4.+loc.y*18.)*.012;
      float dark=.055+.34*diffuse+.18*crest-.045*basin+grain;
      float pearl=.29+.52*diffuse+.10*crest-.09*basin+grain;
      float threads=wire*(1.-smoothstep(13.,65.,depth));
      float rock=mix(dark+threads*.115,pearl-threads*.072,lightMode);
      float mist=1.-exp(-max(depth-4.,0.)*(.013+.023*basin));
      float horizon=exp(-abs(loc.x+4.)*.028);
      float value=mix(rock,mix(.35+.46*horizon,.96,lightMode),mist);
      gl_FragColor=vec4(vec3(value),1.-smoothstep(78.,109.,depth));
    }` })
  const mountains = new THREE.Mesh(grid,material)
  scene.add(mountains)
  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2()
  let yaw=0, pitch=0, desiredYaw=0, desiredPitch=0, down=null, frame=0, visible=true, time=0, previous=performance.now()
  let resolution=Math.min(devicePixelRatio,1.5), measuredFrames=0, measuredTime=0
  let lastHit=0, spin=0, tilt=0
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  function draw(now) {
    frame=0
    const elapsed=(now-previous)/1000
    if(!motion.matches && visible && elapsed>0 && elapsed<.15){
      measuredTime+=elapsed; measuredFrames++
      if(measuredFrames>=90){
        const average=measuredTime/measuredFrames
        const next=average>.024?Math.max(.75,resolution*.85):average<.014?Math.min(devicePixelRatio,1.5,resolution+.1):resolution
        if(next!==resolution){resolution=next;renderer.setPixelRatio(resolution)}
        measuredTime=0; measuredFrames=0
      }
    }
    const dt=Math.min(.06,elapsed)
    previous=now
    time+=dt
    const intro=motion.matches?0:Math.exp(-time*1.3)
    if(!down && !motion.matches){
      desiredYaw=THREE.MathUtils.clamp(desiredYaw+spin*dt,-1,1); desiredPitch=THREE.MathUtils.clamp(desiredPitch+tilt*dt,-1.5,1.5)
      spin*=Math.exp(-9*dt);tilt*=Math.exp(-9*dt)
    }
    uniforms.hoverSpot.value.z*=Math.exp(-2.4*dt)
    yaw+=(desiredYaw-yaw)*(1-Math.exp(-8*dt))
    pitch+=(desiredPitch-pitch)*(1-Math.exp(-8*dt))
    const journey=motion.matches?0:Math.min(1,window.scrollY/canvas.clientHeight)
    camera.position.set(yaw*4,7.1+intro*12+pitch-journey*.65,19+intro*6-journey*3.5)
    camera.lookAt(yaw*7,9.8+pitch*.4,-22)
    uniforms.clock.value=time
    uniforms.lightMode.value=document.documentElement.dataset.theme==='light'?1:0
    renderer.render(scene,camera)
    if(visible && !document.hidden && !motion.matches) frame=requestAnimationFrame(draw)
  }
  function refresh(){if(!frame && visible && !document.hidden) frame=requestAnimationFrame(draw)}
  function resize(){
    const {width,height}=canvas.getBoundingClientRect()
    camera.aspect=width/Math.max(1,height); camera.updateProjectionMatrix()
    renderer.setPixelRatio(resolution); renderer.setSize(width,height,false); refresh()
  }
  function start(e){
    if(!e.isPrimary || e.button!==0)return
    down={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,stamp:e.timeStamp,yaw,pitch}
    spin=tilt=0
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e){
    if(motion.matches || !e.isPrimary)return
    if(down){
      const dt=Math.max(8,e.timeStamp-down.stamp)
      spin=THREE.MathUtils.clamp((down.lastX-e.clientX)*4/dt,-3,3)
      tilt=THREE.MathUtils.clamp((e.clientY-down.lastY)*6/dt,-4,4)
      desiredYaw=THREE.MathUtils.clamp(down.yaw+(down.x-e.clientX)/240,-1,1)
      desiredPitch=THREE.MathUtils.clamp(down.pitch+(e.clientY-down.y)/150,-1.5,1.5)
      Object.assign(down,{lastX:e.clientX,lastY:e.clientY,stamp:e.timeStamp})
    }else if(e.timeStamp-lastHit>60){
      lastHit=e.timeStamp
      const rect=canvas.getBoundingClientRect()
      pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2)
      ray.setFromCamera(pointer,camera)
      const hit=ray.intersectObject(mountains)[0]
      if(hit) uniforms.hoverSpot.value.set(hit.point.x,hit.point.z,Math.min(.55,.12+Math.hypot(e.movementX,e.movementY)*.012))
    }
  }
  function end(e){
    if(down && e.type==='pointerup' && Math.hypot(e.clientX-down.x,e.clientY-down.y)<6 && !motion.matches){
      const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2)
      ray.setFromCamera(pointer,camera); const hit=ray.intersectObject(mountains)[0]
      if(hit) uniforms.impact.value.set(hit.point.x,hit.point.z,time)
    }
    if(down && e.timeStamp-down.stamp>100)spin=tilt=0
    down=null
  }
  const observer=new ResizeObserver(resize); observer.observe(canvas)
  const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()});visibility.observe(canvas)
  const theme=new MutationObserver(refresh);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  const events={pointerdown:start,pointermove:move,pointerup:end,pointercancel:end}
  for(const [type,fn] of Object.entries(events))canvas.addEventListener(type,fn)
  document.addEventListener('visibilitychange',refresh);motion.addEventListener('change',refresh);resize()
  return ()=>{cancelAnimationFrame(frame);observer.disconnect();visibility.disconnect();theme.disconnect();document.removeEventListener('visibilitychange',refresh);motion.removeEventListener('change',refresh);for(const [type,fn] of Object.entries(events))canvas.removeEventListener(type,fn);grid.dispose();material.dispose();renderer.dispose()}
}
