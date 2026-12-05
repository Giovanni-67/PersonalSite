import * as T from 'three'
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js'
import {prepareArt} from './environmentArt'
import { environmentNames, fillTargets } from './environmentTargets'
import { makeEnvironmentSurfaces } from './environmentSurfaces'
import { grainFragment, grainVertex, positionStep, velocityStep } from './sculptureShaders'

const themeTokens = {primary:'--fluid-low', secondary:'--fluid-tint', impact:'--jade-light',
  ambient:'--bone-deep', highlight:'--fluid-high', atmosphere:'--hero-bg'}
const uniform = value => ({value})

export function createParticleSculpture(canvas) {
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance'})
  renderer.setClearColor(0,0)
  const side = matchMedia('(pointer:coarse)').matches ? 224 : (navigator.hardwareConcurrency >= 8 ? 384 : 320)
  const count = side*side
  const compute = new GPUComputationRenderer(side,side,renderer)
  // Full precision retains small swimming increments at high refresh rates.
  compute.setDataType(T.FloatType)
  const homes=compute.createTexture(), grains=compute.createTexture(), zero=compute.createTexture()
  let activeTheme=document.documentElement.dataset.theme || 'abyss'
  const weights=uniform(new T.Vector3())
  const desired=new T.Vector3()
  const art=new Map()
  let disposed=false, firstArt=true
  const colors=new T.DataTexture(new Uint8Array(count*4).fill(255),side,side)
  colors.needsUpdate=true
  const motion=compute.createTexture()
  const textured=uniform(0)
  function selectTargets(name){
    const field=art.get(name)
    if(field){
      canvas.dataset.environment=name
      homes.image.data.set(field.points)
      grains.image.data.set(field.grains)
      colors.image.data.set(field.colors)
      motion.image.data.set(field.motion)
      motion.needsUpdate=true
      colors.needsUpdate=true
    }else fillTargets(name,homes.image.data,grains.image.data)
    textured.value=field?1:0
    homes.needsUpdate=grains.needsUpdate=true
    desired.set(Number(name==='abyss'),Number(name==='chrome'),Number(name==='jade'))
    activeTheme=name
  }
  selectTargets(environmentNames.includes(activeTheme)?activeTheme:'abyss')
  weights.value.copy(desired)
  const positions=compute.addVariable('positions',positionStep,homes)
  const velocities=compute.addVariable('velocities',velocityStep,zero)
  for(const variable of [positions,velocities]) compute.setVariableDependencies(variable,[positions,velocities])
  const hits=Array.from({length:8},()=>new T.Vector4(0,0,0,-1))
  const axes=hits.map(()=>new T.Vector3())
  const pointer=new T.Vector3(20,20,20), sweep=new T.Vector3()
  const dt=uniform(0)
  Object.assign(positions.material.uniforms,{dt})
  const dynamics={dt,motion:uniform(motion),weights,time:uniform(0),homes:uniform(homes),grains:uniform(grains),
    pointer:uniform(pointer),sweep:uniform(sweep),hits:uniform(hits),axes:uniform(axes)}
  Object.assign(velocities.material.uniforms,dynamics)
  const supported=renderer.extensions.has('EXT_color_buffer_float') && compute.init()===null
  const uniforms={weights,time:dynamics.time,motion:uniform(motion),colors:uniform(colors),textured,positions:uniform(homes),velocities:uniform(zero),grains:uniform(grains),pixelScale:uniform(1),
    bloom:uniform(.07),pass:uniform(0)}
  const palette={}
  for(const key of Object.keys(themeTokens)){
    uniforms[key]=uniform(new T.Color())
    palette[key]=new T.Color()
  }
  let targetBloom=.07
  function theme(immediate=false){
    const name=document.documentElement.dataset.theme
    if(environmentNames.includes(name) && name!==activeTheme) selectTargets(name)
    loadArt(activeTheme)
    if(immediate) weights.value.copy(desired)
    const style=getComputedStyle(document.documentElement)
    for(const [key,token] of Object.entries(themeTokens)){
      palette[key].setStyle(style.getPropertyValue(token).trim())
      if(immediate) uniforms[key].value.copy(palette[key])
    }
    targetBloom=parseFloat(style.getPropertyValue('--particle-bloom')) || .065
    if(immediate) uniforms.bloom.value=targetBloom
  }
  const geometry=new T.BufferGeometry()
  const lookups=new Float32Array(count*2)
  for(let i=0;i<count;i++){
    lookups[i*2]=(i%side+.5)/side
    lookups[i*2+1]=(Math.floor(i/side)+.5)/side
  }
  // Three uses the position attribute count to issue the point draw.
  geometry.setAttribute('position',new T.BufferAttribute(homes.image.data,4))
  geometry.setAttribute('lookup',new T.BufferAttribute(lookups,2))
  const material=new T.ShaderMaterial({vertexShader:grainVertex,fragmentShader:grainFragment,uniforms})
  const scene=new T.Scene(), body=new T.Points(geometry,material)
  body.frustumCulled=false
  scene.add(body)
  const glow=new T.ShaderMaterial({vertexShader:grainVertex,fragmentShader:grainFragment,uniforms:{...uniforms,pass:uniform(2)}})
  glow.transparent=true
  glow.blending=T.AdditiveBlending
  glow.depthWrite=false
  const halo=new T.Points(geometry,glow)
  halo.frustumCulled=false
  body.add(halo)
  const surfaces=makeEnvironmentSurfaces(scene,weights,dynamics.time,dynamics.pointer,dynamics.hits)
  const pending=new Set()
  function loadArt(name){
    if(art.has(name)||pending.has(name))return
    const index=environmentNames.indexOf(name)
    pending.add(name)
    prepareArt(name,count,()=>disposed).then(field=>{
      if(!field)return
      if(disposed){field.surface.dispose();return}
      art.set(name,field);surfaces.art(index,field.surface)
      if(activeTheme===name){
        selectTargets(name)
        if(firstArt && supported){
          for(const buffer of positions.renderTargets)compute.renderTexture(homes,buffer)
        }
        firstArt=false
        canvas.dataset.environment=name
        canvas.dispatchEvent(new Event('environmentready'))
      }
    }).catch(()=>{/* Keep the procedural scene if the artwork cannot decode. */}).finally(()=>pending.delete(name))
  }
  theme(true)
  const camera=new T.OrthographicCamera(-3.2,3.2,1.8,-1.8,.1,30)
  const interactionPlane=new T.Plane(new T.Vector3(0,0,1),0)
  const ray=new T.Raycaster(), ndc=new T.Vector2()
  let pickBuffer
  const pixel=new Uint8Array(4)
  let nextHit=0,elapsed=0,previousPointer=0,cssWidth=1,cssHeight=1

  function resize(width,height,quality){
    cssWidth=width
    cssHeight=height
    const ratio=Math.min(devicePixelRatio,1.7,Math.sqrt(1300000/(width*height)))*quality
    renderer.setPixelRatio(ratio)
    renderer.setSize(width,height,false)
    pickBuffer?.setSize(canvas.width,canvas.height)
    const aspect=width/height
    const spanX=Math.min(6.4,3.6*aspect)
    const spanY=spanX/aspect
    camera.left=-spanX/2; camera.right=spanX/2
    camera.top=spanY/2; camera.bottom=-spanY/2
    camera.position.set(aspect<1?1.02:0,0,5)
    surfaces.resize(spanX,spanY,camera.position.x,camera.position.y)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const active=Math.max(50176,Math.floor(count*quality*quality))
    geometry.setDrawRange(0,active)
    uniforms.pixelScale.value=canvas.width/spanX*.045*Math.sqrt(count/active)*Math.sqrt(100000/count)
    canvas.dataset.particles=String(active)
  }
  function coordinates(event){
    const r=canvas.getBoundingClientRect()
    const x=(event.clientX-r.left)/cssWidth, y=(event.clientY-r.top)/cssHeight
    ndc.set(2*x-1,1-2*y)
    return x>=0 && x<=1 && y>=0 && y<=1
  }
  function leave(){ pointer.set(20,20,20); sweep.set(0,0,0); previousPointer=0 }
  function hover(event){
    if(!coordinates(event)) return leave()
    ray.setFromCamera(ndc,camera)
    const point=ray.ray.intersectPlane(interactionPlane,new T.Vector3())
    if(!point) return leave()
    const seconds=(event.timeStamp-previousPointer)/1000
    if(previousPointer && seconds>0 && seconds<.2) sweep.subVectors(point,pointer).multiplyScalar(1/Math.max(.009,seconds)).clampLength(0,7)
    else sweep.set(0,0,0)
    pointer.copy(point)
    previousPointer=event.timeStamp
  }
  function strike(event){
    if(!supported || !coordinates(event)) return
    // Pick the frontmost *displaced particle*, including ejecta on subsequent hits.
    const x=Math.min(canvas.width-1,Math.floor((ndc.x+1)*.5*canvas.width))
    const y=Math.min(canvas.height-1,Math.floor((ndc.y+1)*.5*canvas.height))
    pickBuffer ??= new T.WebGLRenderTarget(canvas.width,canvas.height)
    pickBuffer.scissor.set(x,y,1,1)
    pickBuffer.scissorTest=true
    renderer.setRenderTarget(pickBuffer)
    uniforms.pass.value=1
    surfaces.show(false)
    halo.visible=false
    renderer.render(scene,camera)
    renderer.readRenderTargetPixels(pickBuffer,x,y,1,1,pixel)
    renderer.setRenderTarget(null)
    uniforms.pass.value=0
    halo.visible=true
    surfaces.show(true)
    ray.setFromCamera(ndc,camera)
    const origin=new T.Vector3(pixel[0],pixel[1],pixel[2]).multiplyScalar(10/255).addScalar(-5)
    if(!pixel[3]) ray.ray.intersectPlane(interactionPlane,origin)
    hits[nextHit].set(origin.x,origin.y,origin.z,0)
    const direction=axes[nextHit]
    direction.set(origin.x*.9-.42*origin.y,origin.y*.75+.44*origin.x,.65+origin.z*.5)
      .addScaledVector(sweep,.12).normalize()
    nextHit=(nextHit+1)%hits.length
  }
  function render(seconds,still){
    const step=still ? 0 : Math.min(.04,seconds)
    elapsed+=step
    dynamics.time.value=elapsed
    dt.value=step
    if(supported && step>0){
      compute.compute()
      for(const h of hits) if(h.w>=0) h.w+=step
      sweep.multiplyScalar(Math.exp(-step*6))
      uniforms.positions.value=compute.getCurrentRenderTarget(positions).texture
      uniforms.velocities.value=compute.getCurrentRenderTarget(velocities).texture
    }else if(still){
      uniforms.positions.value=homes
      uniforms.velocities.value=zero
    }
    const blend=still ? 1 : 1-Math.exp(-seconds*3)
    weights.value.lerp(desired,blend)
    for(const key of Object.keys(palette)) uniforms[key].value.lerp(palette[key],blend)
    uniforms.bloom.value=T.MathUtils.lerp(uniforms.bloom.value,targetBloom,blend)
    renderer.render(scene,camera)
  }
  return {resize,theme,render,hover,leave,strike,dispose(){
    disposed=true;for(const field of art.values())field.surface.dispose();colors.dispose();motion.dispose();
    pickBuffer?.dispose(); geometry.dispose(); material.dispose(); glow.dispose()
    surfaces.dispose(); grains.dispose(); compute.dispose(); renderer.dispose()
  }}
}
