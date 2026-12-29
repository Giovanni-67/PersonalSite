import { plantGarden } from './garden'
import { environmentUrl } from './environmentUrl'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { buildPavilions } from './pavilions'
import { courtyardSky } from './courtyardSky'
import { paperMid } from '../effects/chromePaper'
import { createPlayback, performanceProgress } from './cinematicPlayback'

const smooth = (a,b,x) => T.MathUtils.smoothstep(x,a,b)
const gray = n => new T.Color().setRGB(n,n,n,T.SRGBColorSpace)

function grain(wood) {
  const size=256, data=new Uint8Array(size*size*4)
  let seed=721
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const bend=2*Math.sin(y*Math.PI/128)+1.4*Math.sin(y*Math.PI/64+x*.035)
    const ring=Math.sin((x+bend)*Math.PI/8)
    const v=wood?179+22*ring+13*Math.sin((x+bend)*Math.PI/2)+17*(seed/4294967296):
      188+22*(seed/4294967296)+9*Math.sin(x*.28+Math.sin(y*.11))
    data.set([v,v,v,255],(y*size+x)*4)
  }
  const texture=new T.DataTexture(data,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.generateMipmaps=true;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
  texture.needsUpdate=true
  return texture
}

export function mountCourt(canvas,host,{introductionOnly=false, remote=null, assetBase=document.baseURI}={}) {
  const assets=new T.LoadingManager()
  let courtReady=false
  assets.onLoad=()=>{courtReady=true;preparePlayback()}
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(52,1,.08,100)
  scene.background=new T.Color();scene.fog=new T.Fog(0,12,54)
  const sky=courtyardSky();scene.add(sky)
  const wood=grain(true),stone=grain(false)
  const material=(tone,map,roughness=.8)=>new T.MeshStandardMaterial({color:gray(tone),map,bumpMap:map,bumpScale:.023,roughness,roughnessMap:map})
  const timber=material(.43,wood), rail=material(.30,wood), rock=material(.63,stone),tile=material(.40,stone,.54), plaster=material(.78,stone), recess=material(.19,wood)
  const surfaces=[]
  const loader=remote ? new T.ImageBitmapLoader(assets) : new T.TextureLoader(assets)
  if (remote) loader.setOptions({ imageOrientation:'flipY', colorSpaceConversion:'none' })
  // A graded CC0 Poly Haven sky in full HDR range. It lights the scene through
  // image-based lighting and is tone-compressed only for the visible dome.
  let exterior
  new HDRLoader(assets).load(new URL(environmentUrl('courtyard-sky.hdr'),assetBase).href,texture=>{
    if(disposed){texture.dispose();return}
    exterior=texture
    texture.mapping=T.EquirectangularReflectionMapping
    sky.material.uniforms.panorama.value=texture
    sky.material.uniforms.loaded.value=1
    scene.environment=texture
    scene.environmentRotation.y=sky.rotation.y
    schedule()
  })
  function surface(label,materials) {
    for(const [property,suffix] of [['map','color'],['normalMap','normal'],['roughnessMap','roughness']]){
      const url=new URL(environmentUrl(`${label}-${suffix}.webp`),assetBase).href
      const texture=remote ? new T.Texture() : loader.load(url,schedule)
      if (remote) loader.load(url, bitmap => {
        texture.image=bitmap
        texture.needsUpdate=true
      })
      texture.colorSpace=property==='map' ? T.SRGBColorSpace : T.NoColorSpace
      texture.wrapS=texture.wrapT=T.RepeatWrapping
      texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
      surfaces.push(texture)
      for(const mat of materials)mat[property]=texture
    }
    for(const mat of materials){ mat.bumpMap=null;mat.normalScale.setScalar(.65) }
  }
  surface('timber',[timber,rail,recess])
  surface('paving',[rock])
  timber.color.set(0x962d25); rail.color.set(0x672528); rock.color.set(0x908f86)
  tile.color.set(0x233638); plaster.color.set(0xdcd1b9); recess.color.set(0x30181a)
  recess.emissive.set(0xffa451)
  const hardware=new T.MeshStandardMaterial({color:0xc9924f,roughness:.32,metalness:.64})
  const lantern=new T.MeshStandardMaterial({color:0xb41916,emissive:0xff3210,roughness:.7})
  const silk=new T.SphereGeometry(.5,16,10)
  const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,12)
  const batches=new Map(),dummy=new T.Object3D()
  function piece(parent,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0,geo=box){
    if(!batches.has(parent))batches.set(parent,new Map())
    const parts=batches.get(parent), key=mat.uuid+geo.uuid
    if(!parts.has(key))parts.set(key,{geo,mat,matrices:[]})
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz)
    dummy.updateMatrix();parts.get(key).matrices.push(dummy.matrix.clone())
  }
  // Each gallery faces the open court. Negative local Z runs into the building.
  for(let side=1;side<4;side++){
    const wall=new T.Group();wall.rotation.y=side*Math.PI/2
    wall.position.set(-9*Math.sin(wall.rotation.y),0,-9*Math.cos(wall.rotation.y));scene.add(wall)
    // Leave an uninterrupted path at paving level through the entrance.
    // The gallery plinth and step would otherwise cut through both leaves.
    const gap = side === 2 ? 1.88 : 0
    for (const sign of gap ? [-1,1] : [0]) {
      const x = sign*(10+gap)/2
      const width = gap ? 10-gap : 20
      piece(wall,rock,x,.19,-.55,width,.38,4.8)
      piece(wall,rock,x,.09,1.98,width,.18,.4)
    }
    piece(wall,plaster,0,2.32,-2.75,23.75,4,.25)
    for(let i=-3;i<=3;i++){
      const x=i*2.8
      piece(wall,recess,x,2.05,-2.54,2.56,3.3,.18)
      piece(wall,timber,x,.94,-2.37,2.43,1.02,.14)
      for(let j=-3;j<=3;j++)piece(wall,timber,x+j*.36,2.62,-2.35,.055,2.11,.08)
      for(const k of [-1,1]) {
        piece(wall,rail,x+k*.61,1.03,-2.23,1.08,.71,.10)
        piece(wall,timber,x+k*1.22,2.57,-2.18,.095,2.27,.13)
        for(const y of [1.83,3.39]) {
          piece(wall,rail,x+k*.76,y,-2.21,.72,.06,.08)
          piece(wall,rail,x+k*.42,y,-2.21,.06,.36,.08)
        }
      }
      const post = gap && Math.abs(x-1.4)<gap ? Math.sign(x-1.4)*(gap+.27) : x-1.4
      for(const k of [-1,1])piece(wall,rail,post+k*.36,3.69,.98,.12,.77,.2,0,0,-k*.92)
      piece(wall,rock,post,.69,.98,.40,.08,.40,0,0,0,round)
      for(let j=0;j<6;j++)piece(wall,timber,x,1.61+j*.39,-2.29,2.53,.056,.085)
      piece(wall,rock,post,.53,.98,.44,.3,.44,0,0,0,round)
      piece(wall,timber,post,2.28,.98,.30,3.36,.30,0,0,0,round)
      if(i%2===0){
        piece(wall,rail,x,3.68,.98,.025,.46,.025)
        piece(wall,lantern,x,3.25,.98,.53,.50,.53,0,0,0,silk)
        for(const y of [3.07,3.43])piece(wall,hardware,x,y,.98,.38,.014,.38,0,0,0,round)
        for(const y of [3.02,3.48])piece(wall,hardware,x,y,.98,.22,.055,.22,0,0,0,round)
        piece(wall,lantern,x,2.86,.98,.065,.29,.065,0,0,0,round)
      }
      for(let k=0;k<3;k++)piece(wall,rail,post,3.84+k*.13,.98,.48+k*.28,.14,.58+k*.2)
    }
    piece(wall,rail,0,4.14,-.49,20,.22,5.2)
    piece(wall,timber,0,4.05,.98,20,.37,.38)
    piece(wall,rail,0,3.84,-2.4,20,.25,.27)
    // Concave roof pitch and gently lifted eave tips, built in overlapping tile courses.
    for(let i=-43;i<=43;i++){
      const x=i*.235
      for(let j=0;j<9;j++){
        const t=j/8,z=2.15-t*5.25
        const lift=.33*Math.pow(Math.abs(i)/43,7)*(1-t)
        const y=4.04+.35*t+1.57*t*t+lift
        const pitch=Math.atan((.35+3.14*t)/5.25)
        if(j===0)piece(wall,tile,x+.108,y+.035,z+.39,.155,.08,.155,Math.PI/2,0,0,round)
        piece(wall,tile,x,y,z,.255,.10,.78,pitch)
        piece(wall,tile,x+.108,y+.061,z,.091,.76,.091,Math.PI/2+pitch,0,0,round)
      }
    }
    piece(wall,tile,0,6.04,-3.22,20.6,.25,.25)
  }
  piece(scene,rock,0,-.21,0,30,.3,32)
  for(let row=-11;row<=11;row++)for(let i=-7;i<=7;i++){
    piece(scene,rock,(i+(row%2)*.5)*1.38,-.045,row*.86,1.368,.09,.848)
  }
  for (let stair=0;stair<3;stair++) {
    piece(scene,rock,0,.07+stair*.14,-8.1-stair*.39,6.2-stair*.24,.14,.45)
  }
  piece(scene,rock,0,.58,-9.7,4,.3,1.48)
  piece(scene,rock,0,.22,-21,40,.44,24.2)
  // Join the side walls behind the hall, including the corners visible on wide screens.
  piece(scene,plaster,0,2.32,-11,24,3.86,.38)
  piece(scene,rock,0,.82,-10.8,24,.76,.26)
  piece(scene,tile,0,4.28,-11,24,.25,.88)
  const gardenMaterials=plantGarden(scene,piece,rock)
  buildPavilions({scene,piece,timber,rail,rock,tile,plaster,recess,hardware,lantern,round,silk})
  const ring=new T.TorusGeometry(.095,.014,8,32)
  const doors=[]
  for(const sign of [-1,1]){
    const hinge=new T.Group();hinge.position.set(sign*1.58,.038,7.55);scene.add(hinge);doors.push(hinge)
    const center=-sign*.79
    for(let i=0;i<6;i++)piece(hinge,timber,-sign*(i+.5)*1.58/6,1.823,0,.254,3.646,.135)
    for(const y of [.21,1.61,3.48])piece(hinge,rail,center,y,.09,1.57,.18,.11)
    for(const x of [.12,1.46])piece(hinge,rail,-sign*x,1.86,.09,.13,3.55,.11)
    // The raised fretwork is set inside the stiles. Every turn joins
    // its neighbour and casts a small shadow onto the timber panel.
    function fret(points) {
      for(let i=1;i<points.length;i++){
        const [x0,y0]=points[i-1],[x1,y1]=points[i]
        const dx=x1-x0,dy=y1-y0
        piece(hinge,timber,center+(x0+x1)*.5,(y0+y1)*.5,.129,
          Math.hypot(dx,dy)+.022,.035,.038,0,0,Math.atan2(dy,dx))
      }
    }
    for(const y of [1.89,3.24])piece(hinge,rail,center,y,.105,1.18,.064,.092)
    for(const x of [-.56,.56])piece(hinge,rail,center+x,2.56,.105,.063,1.35,.092)
    for(const flip of [-1,1]){
      const inset=[[.558,1.96],[.35,1.96],[.35,2.09],[.45,2.09],[.45,2.24],[.23,2.24],[.23,2.45],[0,2.64]]
      for(const mirrored of [false,true])fret(inset.map(([x,y])=>[x*flip,mirrored?5.14-y:y]))
    }
    for(const x of [-.53,.53])piece(hinge,rail,center+x,.91,.098,.055,1.04,.059)
    for(const y of [.40,1.42])piece(hinge,rail,center,y,.098,1.10,.055,.059)
    piece(hinge,hardware,-sign*1.34,1.55,.18,.14,.18,.09)
    piece(hinge,hardware,-sign*1.34,1.43,.25,1,1,1,0,0,0,ring)
    piece(scene,timber,sign*1.77,1.98,7.55,.34,3.96,.48)
    piece(scene,plaster,sign*5.9,1.96,7.65,8.1,3.92,.45)
  }
  piece(scene,rock,0,.009,7.55,3.18,.018,.55)
  piece(scene,rail,0,3.92,7.55,12,.39,.57)
  let encounter,requested=false,disposed=false
  const lookRig=new T.PerspectiveCamera(),lookTarget=new T.Vector3()
  const wireMat=new T.LineBasicMaterial({color:0x888888,transparent:true,opacity:0,depthWrite:false})
  const lines=[]
  for(const [parent,parts] of batches)for(const {geo,mat,matrices} of parts.values()){
    const mesh=new T.InstancedMesh(geo,mat,matrices.length)
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
    if(mat===tile || mat===rock){
      const shade=new T.Color()
      matrices.forEach((_,i)=>mesh.setColorAt(i,shade.setScalar(.78+.22*(.5+.5*Math.sin(i*78.23)))))
    }
    mesh.castShadow=mesh.receiveShadow=true; parent.add(mesh)
    if(!introductionOnly && geo===box && mat!==tile){
      const edges=new T.EdgesGeometry(geo), vertices=[], point=new T.Vector3()
      for(const matrix of matrices)for(let i=0;i<edges.attributes.position.count;i++){
        point.fromBufferAttribute(edges.attributes.position,i).applyMatrix4(matrix)
        vertices.push(point.x,point.y,point.z)
      }
      edges.dispose()
      const geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      const line=new T.LineSegments(geometry,wireMat);lines.push(line);parent.add(line)
    }
  }
  const ambient=new T.HemisphereLight(0xb4d6ff,0xa79e99,1)
  const sun=new T.DirectionalLight(0xffffff,2);sun.position.set(-8,15,8)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,far:50})
  sun.shadow.normalBias=.018;scene.add(sun,ambient)
  // Broad fill from the courtyard opening reveals joinery under the deep
  // eaves and gives the iron pulls a reflection before the gate opens.
  const bounce=new T.DirectionalLight(0xf3e7dc,.75)
  bounce.position.set(7,4,18)
  scene.add(bounce)
  const motion=remote || matchMedia('(prefers-reduced-motion: reduce)'),events=new AbortController(),opts={signal:events.signal}
  let yaw=0,pitch=0,targetX=0,targetY=0,down=null,elapsed=0,last=0,frame=0,visible=true
  const playback=createPlayback()
  let actorReady=false, compiled=false, compiling=false, previousState=''
  let shadowsSettled = false
  canvas.addEventListener('webglcontextrestored', () => { shadowsSettled = false; schedule() }, opts)
  let introSeconds=0, introFinished=false
  let captureSeconds=null
  let departed=false
  let intent=0, touchY=null, lastInput=0, readyTimeout=0, resetUntil=0
  function publish(){
    const state=playback.state
    if(!introductionOnly)host.dataset.state=state
    if(!remote && state!==previousState){previousState=state;host.dispatchEvent(new CustomEvent('cinematic-state',{detail:{state}}))}
  }
  function complete(jump=true){
    departed=false;playback.finish();publish();document.documentElement.removeAttribute('data-impact')
    if(jump)host.dispatchEvent(new CustomEvent('cinematic-complete'))
    schedule()
  }
  function reset(){
    playback.reset();resetUntil=performance.now()+450;elapsed=0;yaw=pitch=targetX=targetY=0;last=performance.now();intent=0
    host.style.setProperty('--impact','0');host.style.setProperty('--surface','1')
    publish();schedule()
  }
  async function preparePlayback(){
    if(disposed||!courtReady||(!introductionOnly&&!actorReady)||compiled||compiling)return
    compiling=true
    try {
      encounter?.update(.04,camera,light)
      await renderer.compileAsync(scene,camera)
      if (!disposed) { encounter?.update(0,camera,light); compiled=true }
    } catch(error) { console.warn('Cinematic shader preparation failed.',error) }
    finally {
      compiling=false
      // Three.js polls its program cache asynchronously. Retain the resources
      // until that poll settles, even when the visitor has already left.
      if (disposed) releaseResources()
    }
    if(disposed)return
    playback.ready();publish();last=performance.now();schedule()
  }
  function preload(){
    if(introductionOnly||requested||disposed||motion.matches)return
    requested=true
    import('./courtyardEncounter').then(({createEncounter})=>{
      if(!disposed)encounter=createEncounter(scene,()=>{actorReady=true;preparePlayback();schedule()})
    }).catch(error=>console.warn('Cinematic could not initialize.',error))
  }
  function trigger(){
    if(introductionOnly||motion.matches||playback.state!=='idle'||scrollY>host.offsetTop+8||performance.now()<resetUntil)return false
    playback.request(compiled);publish();preload();last=performance.now();schedule()
    clearTimeout(readyTimeout)
    readyTimeout=setTimeout(()=>{if(playback.state==='loading')complete()},20000)
    return true
  }
  function downward(amount,event){
    if(playback.state==='playing'||playback.state==='loading'){event.preventDefault();return}
    if(amount<=0||motion.matches||playback.state!=='idle'||scrollY>host.offsetTop+8)return
    const now=performance.now();if(now-lastInput>250)intent=0;lastInput=now;intent+=amount
    if(intent>=18&&performance.now()>=resetUntil){event.preventDefault();trigger()}
  }
  publish()
  const preloadTimer=setTimeout(preload,200)
  if(host.dataset.pendingTrigger==='true'){delete host.dataset.pendingTrigger;trigger()}
  let light=Number((remote ? remote.theme : document.documentElement.dataset.theme)==='light'), resolution=1,slow=0

  function resize(){
    if(disposed)return
    camera.aspect=(remote?.width ?? canvas.clientWidth)/Math.max(1,(remote?.height ?? canvas.clientHeight))
    camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(remote?.ratio ?? devicePixelRatio,1.5)*resolution)
    renderer.setSize((remote?.width ?? canvas.clientWidth),(remote?.height ?? canvas.clientHeight),false);schedule()
  }
  function schedule(){if(disposed)return;if(introductionOnly&&!['intro','resting'].includes(host.dataset.state))return;if(!frame&&visible&&!(remote ? remote.hidden : document.hidden))frame=requestAnimationFrame(draw)}
  function draw(now){
    frame=0
    // The opaque loading cover hides these frames until preparePlayback schedules the first draw.
    if (disposed || !visible || (remote ? remote.hidden : document.hidden) || (introductionOnly && !compiled)) return
    const clockDelta=last?Math.max(0,(now-last)/1000):0
    const dt=captureSeconds===null?Math.min(.08,clockDelta):1/60;last=now;elapsed=playback.seconds
    const before=playback.state
    if(!(remote ? remote.hidden : document.hidden)&&captureSeconds===null)playback.advance(clockDelta)
    if(introductionOnly&&compiled)introSeconds=motion.matches?7:Math.min(7,introSeconds+clockDelta*1.85)
    const seconds=captureSeconds??(introductionOnly?introSeconds:playback.seconds)
    const progress=introductionOnly?0:performanceProgress(seconds)
    if(before==='playing'&&playback.state==='complete')complete()
    host.dataset.progress=progress.toFixed(5)
    const t=seconds
    const travel=smooth(1.05,5.6,t), swing=smooth(.58,3.2,t)
    doors.forEach((door,i)=>door.rotation.y=(i===0?1:-1)*swing*1.49)
    const damp=1-Math.exp(-dt*7)
    if(!down){targetX*=Math.exp(-dt*2.2);targetY*=Math.exp(-dt*2.2)}
    yaw+=(targetX-yaw)*damp;pitch+=(targetY-pitch)*damp
    camera.position.set(yaw*.65,1.64+.32*travel,10.65-6.4*travel)
    // Settle the encounter framing before the wind-up; never move toward the weapon.
    const cameraProgress=Math.min(progress,.64)
    camera.position.x+=smooth(.13,.52,cameraProgress)*.36
    camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=.025+smooth(3.2,6.6,t)*.34+pitch+smooth(.09,.48,cameraProgress)*.19+smooth(.48,.68,cameraProgress)*.046
    // Keep the entrance wide, then tighten the lens as the figure clears the roof.
    // The delayed release keeps the approaching ferrule centred through contact.
    const portrait = camera.aspect < .8
    const framing = smooth(.17,.64,cameraProgress)
    const fov = (portrait ? 74 : 70) - framing * (portrait ? 14 : 25)
    if (camera.fov !== fov) {camera.fov=fov;camera.updateProjectionMatrix()}
    const goal=Number((remote ? remote.theme : document.documentElement.dataset.theme)==='light')
    light=motion.matches?goal:T.MathUtils.lerp(light,goal,1-Math.exp(-dt*5))
    const dissolve=smooth(.88,1,progress)
    const mid=T.MathUtils.lerp(paperMid('dark'),paperMid('light'),light)/255
    scene.background.copy(gray(T.MathUtils.lerp(.22+.66*light,mid,dissolve)))
    sky.position.copy(camera.position);sky.material.uniforms.day.value=light;sky.material.uniforms.blend.value=dissolve;sky.material.uniforms.paper.value=mid
    scene.fog.color.copy(scene.background);scene.fog.near=17-dissolve*39;scene.fog.far=72+smooth(.16,.53,progress)*(40+55*light)-dissolve*(78+55*light)
    scene.fog.color.set(0x344666).lerp(new T.Color(0xe5e8e6), light)
    sun.color.set(0x8db8ff).lerp(new T.Color(0xfff3e7), light)
    lantern.emissiveIntensity=.85-.76*light
    recess.emissiveIntensity=.58-.573*light
    renderer.toneMappingExposure=.92+light*.13;ambient.intensity=.66+light*.23
    bounce.intensity=.52+.12*light;sun.intensity=1.45+1.7*light;scene.environmentIntensity=.21+light*.35
    const approach=smooth(.01,.42,progress)
    sun.position.set(-10+approach*7,18+approach*13,6-approach*47)
    sun.shadow.camera.far=85;sun.shadow.camera.updateProjectionMatrix()
    const recoil=Math.sin((progress-.836)*165)*smooth(.833,.845,progress)*(1-smooth(.85,.892,progress))
    camera.rotation.z=0
    const contact=encounter?.update(progress,camera,light) ?? 0
    if(import.meta.env.DEV)host.dataset.camera=JSON.stringify({position:camera.position.toArray(),rotation:camera.rotation.toArray().slice(0,3),fov:camera.fov})
    // The spectator stays grounded through the thrust. Character motion and
    // shaft extension provide the impact rather than translating/aiming the camera.
    if (remote) {
      postMessage({ camera:host.dataset.camera, arrival:smooth(3.8,6.5,seconds), x:yaw*remote.width*.36, y:pitch*remote.height*.4 })
    } else {
      host.style.setProperty('--name-x',yaw*canvas.clientWidth*.36+'px')
      host.style.setProperty('--name-y',pitch*canvas.clientHeight*.4+'px')
      host.style.setProperty('--impact',Math.max(contact,smooth(.855,.86,progress)))
      document.documentElement.toggleAttribute('data-impact',progress>=.85 && progress<.94 && scrollY<host.offsetHeight)
      wireMat.opacity=Math.sin(dissolve*Math.PI)*.76
      lines.forEach(line=>line.visible=wireMat.opacity>.005)
      host.style.setProperty('--surface',1-smooth(.90,1,progress))
      host.style.setProperty('--arrival',smooth(3.8,6.5,seconds)*(1-smooth(0,.20,progress)))
    }
    // Only the doors move during the live opening. Camera movement and
    // lighting colors do not change the sun's depth map.
    if (introductionOnly) {
      renderer.shadowMap.autoUpdate = !compiled || swing < 1
      if (!renderer.shadowMap.autoUpdate && !shadowsSettled) {
        renderer.shadowMap.needsUpdate = true
        shadowsSettled = true
      }
    }
    renderer.render(scene,camera)
    if (remote && !host.dataset.sceneReady) postMessage({ready:true})
    host.dataset.rendered='true'
    if(captureSeconds!==null)host.dataset.captured=captureSeconds.toFixed(6)
    if(compiled)host.dataset.courtReady='true'
    if(compiled)host.dataset.captureReady='true'
    if(compiled)host.dataset.sceneReady='true'
    if (introductionOnly && introSeconds>=7 && !introFinished) {
      introFinished=true
      if (remote) postMessage({entered:true})
      else host.dispatchEvent(new Event('introduction-complete'))
    }
    // React sooner to sustained low frame rates during the short opening.
    if (captureSeconds === null && resolution > .64) {
      slow = clockDelta > .048 && clockDelta < 1 ? slow + 1 : 0
      if (slow >= (introductionOnly ? 6 : 19)) {
        resolution *= .85
        slow = 0
        resize()
      }
    }
    if(captureSeconds===null && !motion.matches && ((introductionOnly&&compiled&&introSeconds<7) || playback.state==='playing' || down || Math.abs(yaw)+Math.abs(pitch)>.001 || Math.abs(light-goal)>.002))schedule()
  }
  if (remote) {
    resize()
    return message => {
      if (message.view) {
        const { width, height, ratio } = remote
        Object.assign(remote,message.view)
        visible=!remote.hidden
        last=performance.now()
        // Reassigning even identical dimensions clears the offscreen buffer.
        // At film handoff the worker stops drawing, so retain its final frame.
        if (width !== remote.width || height !== remote.height || ratio !== remote.ratio) resize()
        else schedule()
      } else {
        down=message.down
        targetX=T.MathUtils.clamp(targetX-message.dx*.002,-.32,.32)
        targetY=T.MathUtils.clamp(targetY-message.dy*.0017,-.18,.18)
        schedule()
      }
    }
  }
  // Measure the drag in CSS pixels, including the first move after capture.
  let dragX, dragY
  canvas.addEventListener('pointerdown', e => {
    if (motion.matches || playback.state !== 'idle' || e.button !== 0 || !e.isPrimary) return
    down=e.pointerId
    dragX=e.clientX
    dragY=e.clientY
    canvas.setPointerCapture(down)
    last=performance.now()
  },opts)
  canvas.addEventListener('pointermove', e => {
    if (down !== e.pointerId) return
    targetX=T.MathUtils.clamp(targetX-(e.clientX-dragX)*.002,-.32,.32)
    targetY=T.MathUtils.clamp(targetY-(e.clientY-dragY)*.0017,-.18,.18)
    dragX=e.clientX
    dragY=e.clientY
    schedule()
  },opts)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{down=null;schedule()},opts)
  const theme=new MutationObserver(()=>{last=performance.now();schedule()});theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  const observer=new ResizeObserver(resize);observer.observe(canvas)
  const visibility=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(!visible)document.documentElement.removeAttribute('data-impact');last=performance.now();schedule()});visibility.observe(host)
  // The video controller owns gestures when this renderer only draws the introduction.
  if(!introductionOnly){
    window.addEventListener('wheel',e=>downward(e.deltaY,e),{...opts,passive:false})
    window.addEventListener('touchstart',e=>{touchY=e.touches[0]?.clientY??null},{...opts,passive:true})
    window.addEventListener('touchmove',e=>{if(touchY!==null){const y=e.touches[0]?.clientY??touchY;downward(touchY-y,e);touchY=y}},{...opts,passive:false})
    window.addEventListener('keydown',e=>{
      if(e.target.closest('input,textarea,select,button,a,[contenteditable]'))return
      if(['ArrowDown','PageDown',' '].includes(e.key))downward(24,e)
      if(e.key==='Escape'&&['loading','playing'].includes(playback.state))complete()
    },opts)
  }
  document.addEventListener('click',e=>{
    const anchor=e.target.closest('a[href^="#"]')
    if(!anchor)return
    if(anchor.hash==='#top'){reset();return}
    if(!introductionOnly&&['loading','playing'].includes(playback.state))complete(false)
  },opts)
  window.addEventListener('scroll',()=>{
    if(['playing','loading'].includes(playback.state)&&scrollY>host.offsetTop+12){complete(false)}
    if(playback.state==='complete'&&scrollY>host.offsetTop+innerHeight*.4)departed=true
    if(playback.state==='complete'&&departed&&scrollY<=host.offsetTop+2)reset()
    if(!introductionOnly)schedule()
  },{...opts,passive:true})
  document.addEventListener('visibilitychange',()=>{last=performance.now();schedule()},opts);motion.addEventListener('change',()=>{if(motion.matches&&['playing','loading'].includes(playback.state))complete();schedule()},opts)
  if(import.meta.env.DEV)host.addEventListener('cinematic-capture',event=>{captureSeconds=event.detail.seconds;yaw=pitch=targetX=targetY=0;schedule()},opts)
  if(introductionOnly)host.addEventListener('cinematic-state',()=>{last=performance.now();schedule()},opts)
  resize()
  function releaseResources(){
    encounter?.dispose()
    scene.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose()})
    for(const m of [timber,rail,rock,tile,plaster,recess,lantern,wireMat,...gardenMaterials])m.dispose()
    scene.environment=null;exterior?.dispose();bounce.dispose();sky.material.dispose();surfaces.forEach(texture=>texture.dispose());hardware.dispose();wood.dispose();stone.dispose();sun.shadow.dispose();renderer.dispose()
  }
  return ()=>{
    if(disposed)return
    disposed=true;clearTimeout(preloadTimer);clearTimeout(readyTimeout);document.documentElement.removeAttribute('data-impact');events.abort();cancelAnimationFrame(frame);theme.disconnect();observer.disconnect();visibility.disconnect()
    if(!compiling)releaseResources()
  }
}
