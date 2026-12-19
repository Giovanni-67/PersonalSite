import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Group, DoubleSide, BufferGeometry, Float32BufferAttribute, Mesh, Vector3, CatmullRomCurve3, TubeGeometry } from 'three'

// Reuse the courtyard's instanced materials for the seven-bay rear hall.
export function buildPavilions({scene,piece,timber,rail,rock,tile,plaster,recess,hardware,lantern,round,silk}) {
  tile.side=DoubleSide
  const bays=7
  const group=new Group()
  group.position.set(0,.44,-13.5)
  scene.add(group)
  const sides=4, taper=Math.tan(Math.PI/sides)
  const half=bays*1.04
  piece(group,rock,0,.18,0,half*2+1,.36,7)
  const base=.36
  const width=half, depth=3
  for(let side=0;side<sides;side++){
    const face=new Group()
    face.rotation.y=side*2*Math.PI/sides
    group.add(face)
    const w=(side%2?depth:width)*taper, d=side%2?width:depth
    const count=side%2?3:bays, span=w*2/count
    const bar=(mat,x,y,z,a,b,c)=>piece(face,mat,x,base+y,d+z,a,b,c)
    bar(rail,0,.08,0,2*w+.6,.16,.65)
    bar(rail,0,3.05,.43,2*w,.13,1.34)
    bar(timber,0,3.08,0,2*w+.5,.35,.46)
    bar(tile,0,2.9,.165,2*w,.27,.09)
    for(const h of [2.77,3.02])bar(hardware,0,h,.22,2*w,.027,.04)
    for(let i=0;i<=count;i++){
      const post=i*span-w
      piece(face,timber,post,base+1.66,d,.25,3.06,.25,0,0,0,round)
      bar(rock,post,.21,0,.32,.26,.32)
      for(let k=0;k<3;k++)bar(rail,post,2.88+k*.16,.28,.45+k*.34,.17,.62+k*.25)
      if(i===count)break
      const center=post+span/2
      if(side===0 && i===3){
        for(const sign of [-1,1]){
          bar(timber,sign*.51,1.5,-.21,1,2.8,.14)
          bar(rail,sign*.51,1.5,-.13,.81,2.52,.06)
          bar(timber,sign*.51,1.5,-.09,.7,2.38,.045)
          piece(face,hardware,sign*.16,base+1.48,d-.04,.17,.17,.09,0,0,0,silk)
        }
        bar(rail,0,2.92,.35,1.72,.51,.12)
        for(const h of [2.69,3.15])bar(hardware,0,h,.42,1.68,.024,.04)
        continue
      }
      bar(recess,center,1.66,-.33,span,2.88,.14)
      bar(timber,center,.56,-.19,span,.87,.15)
      bar(rail,center,.55,-.09,span*.78,.54,.08)
      if((i===0 || i===count-1))bar(plaster,center,1.69,-.28,span*.92,2.2,.05)
      for(let j=-3;j<=3;j++)bar(timber,center+span*j/8,1.94,-.19,.055,1.99,.1)
      for(const h of [1,1.33,2.48,2.78])bar(timber,center,h,-.14,span,.08,.14)
      if((i===0 || i===count-1)){
        for(const h of [.78,2.6])bar(rail,center,h,.01,span*.85,.065,.065)
        bar(timber,center,1.68,.01,.06,1.85,.065)
      }
      if(side===0 && (i===1||i===count-2)){
        bar(rail,center,2.93,.64,.03,.55,.03)
        piece(face,lantern,center,base+2.48,d+.64,.42,.55,.42,0,0,0,silk)
        for(const h of [2.21,2.75])bar(hardware,center,h,.64,.2,.055,.2)
        bar(hardware,center,2.05,.64,.045,.3,.045)
      }
      if(i>0 && i<count-1)for(const h of [1.14,2.63])for(let j=-3;j<=3;j++)
        bar(rail,center+span*j/8,h,-.06,.17,.17,.055)

    }
    // A continuous hip roof with raised ribs and a curved fascia.
    const overhang=1.32
    const run=depth+overhang
    const rise=2.45
    const point=(u,t)=>{
      const r=overhang-run*t
      const sweep=.68*Math.abs(u)**5*(1-t)**2
      return new Vector3(u*(w+r*taper),base+3.07+rise*(.19*t+.81*t*t)+sweep,d+r)
    }
    const vertices=[],indices=[],n=Math.ceil((w+overhang*taper)*13)
    const edge=[], ribs=[]
    function ridge(points,radius){
      const curve=new CatmullRomCurve3(points)
      ribs.push(new TubeGeometry(curve,points.length,radius,6,false))
    }
    for(let i=0;i<=n;i++){
      const u=2*i/n-1
      const rib=[]
      for(let j=0;j<=12;j++){
        const p=point(u,j/12)
        vertices.push(p.x,p.y,p.z)
        rib.push(p)
        if(j===0)edge.push(p)
        const k=i*13+j
        if(i&&j)indices.push(k-14,k-1,k,k-14,k,k-13)
      }
      if(i===0)ridge(rib,.105)
      else if(i<n)ridge(rib,.04)
    }
    ridge(edge,.088)
    face.add(new Mesh(mergeGeometries(ribs),tile))
    ribs.forEach(rib=>rib.dispose())
    const roof=new BufferGeometry()
    roof.setAttribute('position',new Float32BufferAttribute(vertices,3))
    roof.setIndex(indices)
    roof.computeVertexNormals()
    const tiles=new Mesh(roof,tile)
    tiles.castShadow=tiles.receiveShadow=true
    face.add(tiles)
  }
  piece(group,tile,0,base+5.55,0,2*(width-depth)+.5,.25,.28)
}
