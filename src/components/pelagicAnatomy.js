// Cartilage, vertebrae and paired long bones share a tubular sampler. The
// separate left/right arches and pectoral rays occupy real depth in the field.
import { CatmullRomCurve3, Vector3 } from 'three'

function skeleton(whale) {
  const bones=[], add=(coords,r,weight=1)=>{
    const curve=new CatmullRomCurve3(coords.map(p=>new Vector3(...p)))
    bones.push({curve,r,weight:curve.getLength()*r*weight})
  }
  // Normalized snout-to-fluke axis. x increases toward the tail.
  for(const side of [-1,1]){
    const k=side
    add([[0,.005,0],[.07,.055,k*.041],[.17,.085,k*.067],[.26,.068,k*.052],[.31,.049,0]],.0085,2)
    add([[.015,-.016,0],[.086,-.059,k*.044],[.18,-.088,k*.066],[.235,-.037,k*.064],[.25,.031,k*.046]],.008,1.8)
    add([[.065,.015,k*.039],[.13,.052,k*.055],[.17,.031,k*.073],[.145,.006,k*.070],[.115,.02,k*.061]],.005)
    // Paired nasal capsules, orbital walls and the bridge of the cranium.
    // Closely spaced sections form a solid vaulted skull around open sockets.
    for(let j=0;j<11;j++){
      const f=j/10, x=.044+.142*f, swell=Math.sin(Math.PI*f)
      add([[x,.039+swell*.028,0],[x+.009,.046+swell*.033,k*.032],
        [x+.018,.038+swell*.023,k*(.047+.019*swell)]],.0065)
    }
    add([[.112,.034,k*.061],[.135,.060,k*.073],[.163,.044,k*.075],
      [.166,.010,k*.073],[.143,-.002,k*.071],[.120,.012,k*.065],[.112,.034,k*.061]],.005)
    if(!whale){
      for(let j=0;j<19;j++){
        const t=j/18, x=.034+.13*t, y=-.010-.026*Math.sin(Math.PI*t)
        const z=k*(.022+.04*t)
        add([[x,y,z],[x+.005,y-.012,z],[x+.007,y-.015,z]],.0028)
      }
    }
    const arches=whale?13:5
    for(let j=0;j<arches;j++){
      const t=j/(arches-1),x=(whale?.255:.20)+t*(whale?.34:.09)
      const h=(whale?.145:.076)*(.63+.37*Math.sin(Math.PI*(t*.8+.05)))
      add([[x,.058,0],[x+.014,.021,k*h*.59],[x+.027,-.057,k*h*.75],[x+.018,-h,k*h*.35],[x-.004,-h*.93,k*.014]],whale?.0056:.0042)
    }
    for(let j=0;j<6;j++){
      const f=j/5
      add([[.29+.055*f,-.024,k*.043],[.33+.08*f,-.064,k*.094],[.40+.095*f,-.102,k*.16],
           [whale?.51+.065*f:.44+.05*f,whale?-.16+.045*f:-.12+.036*f,k*(whale?.28:.21)]],.0035)
    }
    if(whale){
      for(let j=0;j<9;j++){const f=j/8;add([[.91,.016,0],[.95,.02,k*.085],[.99-.072*f,.017,k*(.14+.06*f)]],.0028)}
    }else{
      for(let j=0;j<11;j++){
        const f=j/10
        add([[.35+.14*f,.047,k*.002],[.423+.051*f,.12-.045*f,k*.002],[.434+.043*f,.21-.11*f,0]],.0021)
        add([[.91,-.003,0],[.95+.015*f,.08-.025*f,0],[1.02-.044*f,.185-.068*f,0]],.0026)
        add([[.91,-.003,0],[.948,-.049,0],[.981-.024*f,-.11+.055*f,0]],.0023)
      }
    }
  }
  const count=whale?49:65
  for(let j=0;j<count;j++){
    const u=j/(count-1),x=.23+.704*u,y=.051*(1-u)+.012*Math.sin(5*u)
    const r=.018*(1-.72*u)
    const ring=Array.from({length:11},(_,n)=>[x+.002*Math.cos(n*.6),y+r*Math.cos(n*Math.PI/5),r*Math.sin(n*Math.PI/5)])
    add(ring,.0058*(1-.52*u),1.7)
    add([[x-.007,y,0],[x+.009,y,0]],r*.83,1.3)
    add([[x,y,0],[x+.008,y+r*1.3,0],[x+.015,y+r*(whale?3.3:2.),0]],.003)
  }
  let total=0
  for(const bone of bones){total+=bone.weight;bone.end=total}
  return {bones,total}
}
const models=[skeleton(false),skeleton(true)]
const up=new Vector3(0,1,0),forward=new Vector3(0,0,1)
const point=new Vector3(), tangent=new Vector3(), cross=new Vector3(), normal=new Vector3()
// Sample the mineral surface, including the back side of ribs and vertebrae.
export function sampleSkeleton(kind){
  // Cartilage and cranial bone enclose volumes. Leave space for the orbit,
  // mouth and nasal openings so the skull reads in silhouette and side light.
  if(Math.random()<.16){
    const phi=Math.random()*Math.PI*2, v=2*Math.random()-1, r=Math.sqrt(1-v*v)
    const x=Math.cos(phi)*r, z=Math.sin(phi)*r
    const length=kind===0?.092:.114
    point.set(.159+x*length,.047+v*.039,.055*z*(.92+.16*x))
    if(!(Math.abs(z)>.50 && x>-.50 && x<.20 && v<.47)){
      normal.set(x/length,v/.039,z/.055).normalize()
      return {point,normal}
    }
  }
  const {bones,total}=models[kind],pick=Math.random()*total
  let lo=0,hi=bones.length-1
  while(lo<hi){const m=(lo+hi)>>1;if(bones[m].end<pick)lo=m+1;else hi=m}
  const {curve,r}=bones[lo],t=Math.random(),angle=Math.random()*2*Math.PI
  curve.getPoint(t,point);curve.getTangent(t,tangent)
  cross.crossVectors(tangent,Math.abs(tangent.y)>.85?forward:up).normalize()
  normal.crossVectors(tangent,cross).multiplyScalar(Math.sin(angle)).addScaledVector(cross,Math.cos(angle))
  point.addScaledVector(normal,r*(.80+.20*Math.sin(Math.PI*t)))
  return {point,normal}
}
