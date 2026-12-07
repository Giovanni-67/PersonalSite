import {test,expect} from '@playwright/test'

test('evaluated extending ferrule reaches the planted lens without losing its strike line',async({page})=>{
 await page.goto('/')
 const result=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {createEncounter,clipFrame}=await import('/src/components/courtyardEncounter.js')
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  camera.position.set(.36,1.96,4.25)
  let ready
  const loaded=new Promise(resolve=>{ready=resolve}),encounter=createEncounter(scene,ready)
  await loaded
  let staff
  const rods=[]
  scene.traverse(object=>{if(/ruyi/i.test(object.name))staff=object;if(object.isMesh&&object.morphTargetInfluences)rods.push(object)})
  const point=new T.Vector3(),origin=new T.Vector3(),axis=new T.Vector3(),misses=[]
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
  return {maxMiss:Math.max(...misses),endGap}
 })
 expect(result.maxMiss).toBeLessThan(.002)
 expect(result.endGap).toBeGreaterThan(0)
 expect(result.endGap).toBeLessThan(.3)
})
