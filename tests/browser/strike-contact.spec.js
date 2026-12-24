import {test,expect} from '@playwright/test'

test('evaluated extending ferrule reaches the planted lens without losing its strike line',async({page})=>{
 await page.goto('/')
 const result=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {createEncounter,clipFrame}=await import('/src/components/hero/courtyardEncounter.js')
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  camera.position.set(.36,1.96,4.25)
  let ready
  const loaded=new Promise(resolve=>{ready=resolve}),encounter=createEncounter(scene,ready)
  await loaded
  let staff
  const rods=[]
  scene.traverse(object=>{if(/ruyi/i.test(object.name))staff=object;if(object.isMesh&&object.morphTargetInfluences)rods.push(object)})
  const point=new T.Vector3(),origin=new T.Vector3(),axis=new T.Vector3(),misses=[]
  const right=scene.getObjectByName('mixamorigRightHand')
  const left=scene.getObjectByName('mixamorigLeftHand')
  let gripError=0, maxTurn=0, previous
  const chest = scene.getObjectByName('mixamorigSpine2')
  const head = scene.getObjectByName('mixamorigHead')
  let drift = 0, clearance = Infinity, swing = 0
  const carryAt = p => {
   encounter.update(p,camera,0)
   scene.updateMatrixWorld(true)
   origin.setFromMatrixPosition(staff.matrixWorld)
   axis.set(0,1,0).transformDirection(staff.matrixWorld)
   for(const bone of [chest,head]){
    clearance = Math.min(clearance,bone.getWorldPosition(point).sub(origin).cross(axis).length())
   }
   return axis.clone()
  }
  // Sample the walk with a stationary playhead, then scrub back to it.
  const initial = carryAt(.05)
  for(const p of [.1,.2,.3,.4,.49]){
   const before = carryAt(p)
   swing = Math.max(swing,initial.angleTo(before))
   for(let i=0;i<30;i++) drift=Math.max(drift,before.angleTo(carryAt(p)))
   carryAt(.68)
   drift=Math.max(drift,before.angleTo(carryAt(p)))
  }
  // Sample between keys, including the release and the overhead wrist roll.
  for(let frame=162;frame<=222;frame+=.25){
   let lo=.6,hi=.8
   for(let i=0;i<30;i++){const p=(lo+hi)/2;if(clipFrame(p)<frame)lo=p;else hi=p}
   encounter.update((lo+hi)/2,camera,0)
   scene.updateMatrixWorld(true)
   origin.setFromMatrixPosition(staff.matrixWorld)
   axis.set(0,1,0).transformDirection(staff.matrixWorld)
   if(previous) maxTurn=Math.max(maxTurn,previous.angleTo(axis))
   previous=axis.clone()
   const distance=hand=>hand.sub(origin).cross(axis).length()
   gripError=Math.max(gripError,distance(right.localToWorld(point.set(-.012,.082,.035))))
   if(frame<=198) gripError=Math.max(gripError,distance(left.localToWorld(point.set(.005,.10,-.029))))
  }
  let endGap
  for(let frame=232;frame<=240;frame+=.125){
   let lo=.8,hi=.855
   for(let i=0;i<35;i++){const p=(lo+hi)/2;if(clipFrame(p)<frame)lo=p;else hi=p}
   encounter.update((lo+hi)/2,camera,0)
   scene.updateMatrixWorld(true)
   origin.setFromMatrixPosition(staff.matrixWorld)
   axis.set(0,1,0).transformDirection(staff.matrixWorld)
   const delta=camera.position.clone().sub(origin)
   misses.push(delta.clone().addScaledVector(axis,-delta.dot(axis)).length())
   if(frame===240){
    let furthest=-Infinity
    for(const mesh of rods)for(let i=0;i<mesh.geometry.attributes.position.count;i++){
     mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).sub(origin)
     furthest=Math.max(furthest,point.dot(axis))
    }
    endGap=delta.dot(axis)-furthest
   }
  }
  encounter.dispose()
  return {drift,clearance,swing,maxMiss:Math.max(...misses),endGap,gripError,maxTurn}
 })
 expect(result.drift).toBeLessThan(.0001)
 expect(result.clearance).toBeGreaterThan(5)
 expect(result.swing).toBeLessThan(.12)
 expect(result.gripError).toBeLessThan(.002)
 expect(result.maxTurn).toBeLessThan(.11)
 expect(result.maxMiss).toBeLessThan(.002)
 expect(result.endGap).toBeGreaterThan(0)
 expect(result.endGap).toBeLessThan(.3)
})
