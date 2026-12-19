import { Vector3, MeshStandardMaterial, DoubleSide, BufferGeometry, Float32BufferAttribute, DodecahedronGeometry, CylinderGeometry, Euler, Quaternion } from 'three'

// A repeatable planting layout keeps the live camera and recorded encounter aligned.
export function plantGarden(scene, piece, rock) {
  let seed = 731
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const spread = () => random() * 2 - 1
  const bark = new MeshStandardMaterial({color:0x43342a, roughness:1})
  const greens = [0x344325,0x627333,0x859437,0x274333,0x51632a,0x939d43]
  const autumn = [0x972c15,0xc54b14,0x842916,0xde7023]
  const leaves = [...greens,...autumn].map(color => new MeshStandardMaterial({color, side:DoubleSide, roughness:1}))
  const branch = new CylinderGeometry(.36,.5,1,8)
  const stone = new DodecahedronGeometry(.5,1)
  const up = new Vector3(0,1,0)
  const twig = new BufferGeometry()
  const points = []
  for(let i=0;i<65;i++){
    const x=spread(), y=spread(), z=spread()
    if(x*x+y*y+z*z>1)continue
    const a=random()*Math.PI*2, dx=Math.cos(a)*.14, dz=Math.sin(a)*.14
    points.push(x-dx,y,z-dz, x-dz*.46,y+.09,z+dx*.46, x+dx,y+.02,z+dz,
      x+dx,y+.02,z+dz, x+dz*.46,y+.09,z-dx*.46, x-dx,y,z-dz)
  }
  twig.setAttribute('position',new Float32BufferAttribute(points,3))
  twig.computeVertexNormals()
  function cluster(x,y,z,size,red){
    const color=red?greens.length+Math.floor(random()*autumn.length):Math.floor(random()*greens.length)
    piece(scene,leaves[color],x,y,z,size,size*.54,size,spread()*.4,random()*6,spread()*.4,twig)
  }
  function grow(start, direction, radius, level, red){
    const end=start.clone().add(direction)
    const bend=start.clone().addScaledVector(direction,.5)
    bend.x+=radius*Math.sin(start.z*4+level)*.56
    bend.z+=radius*Math.cos(start.x*3+level)*.5
    for(const [from,to,width] of [[start,bend,radius],[bend,end,radius*.82]]){
      const delta=to.clone().sub(from)
      const mid=from.clone().lerp(to,.5)
      const rotation=new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(up,delta.clone().normalize()))
      piece(scene,bark,mid.x,mid.y,mid.z,width,delta.length()*1.18,width,rotation.x,rotation.y,rotation.z,branch)
    }
    if(!level){
      for(let i=0;i<6;i++)cluster(end.x+spread()*.32,end.y+spread()*.19,end.z+spread()*.32,.31+random()*.28,red)
      return
    }
    const angle=random()*6
    for(let j=0;j<3;j++){
      const a=angle+j*2.1
      const next=new Vector3(Math.cos(a),.18+random()*.82,Math.sin(a))
        .addScaledVector(direction,.46).setLength(direction.length()*(.54+.36*random()))
      grow(end,next,radius*.61,level-1,red)
    }
  }
  for(const sign of [-1,1]){
    const x=sign*5.16, z=sign<0?-3.3:-4.85
    for(const edge of [-1,1]){
      piece(scene,rock,x+edge*1.36,.12,-3,.18,.24,8.7)
      piece(scene,rock,x,.12,-3+edge*4.26,2.63,.24,.18)
    }
    piece(scene,bark,x,.09,-3,2.6,.18,8.4)
    grow(new Vector3(x,.13,z),new Vector3(-sign*.42,sign<0?1.83:1.85,.12),.34,4,sign>0)
    for(let i=0;i<32;i++){
      const px=x+spread(), pz=-3+spread()*3.8
      piece(scene,rock,px,.29,pz,.54+random()*.52,.48+random()*.94,.72,spread(),spread(),spread(),stone)
      for(let j=0;j<16;j++)cluster(px+.43*spread(),.34+random()*.38,pz+spread()*.49,.22+random()*.25,false)
    }
  }
  for(const sign of [-1,1]){
    for(let i=0;i<160;i++){
      const a=i*2.4, r=1.46*random()
      cluster(sign*(5.84+r*Math.cos(a)),.59+(.32+random())*(1-r*.47),-8.65+r*.4*Math.sin(a),.44,false)
    }
  }
  return [bark,...leaves]
}
