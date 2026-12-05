// The atlas supplies radiance and density only. Every visible specimen is drawn
// from independently simulated points, with a locally varying volume and pose.
import { sampleSkeleton } from './pelagicAnatomy'

const shoal=Array.from({length:5},(_,i)=>({
  kind:5,x:-1.8+i*.22,y:.86+.10*Math.sin(i*2.4),width:.19+.026*i,depth:-1.1,share:.006
}))
const cast=[
  {kind:0,x:1.15,y:.48,width:4.1,depth:.38,share:.37},
  {kind:1,x:.29,y:-.16,width:5.8,depth:-.17,share:.36},
  {kind:2,x:-1.38,y:.11,width:.43,depth:-.35,share:.024},
  {kind:3,x:1.35,y:-.75,width:.92,depth:-.52,share:.029},
  {kind:4,x:-.57,y:.70,width:.51,depth:-.41,share:.025},...shoal
]

export async function fillMarineField(points, normals, colors, motion) {
  const image=new Image()
  image.src=import.meta.env.BASE_URL+'assets/environments/marine-anatomy.webp'
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=image.width;canvas.height=image.height
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0)
  const regions=[[1,38,236,148],[238,38,251,152],[526,4,169,230],[1,246,239,226],[247,243,224,225],[487,264,230,183]]
  const cells=regions.map(([x,y,w,h])=>{
    const scale=canvas.width/720
    const cellWidth=Math.floor(w*scale),cellHeight=Math.floor(h*scale)
    const rgb=ctx.getImageData(Math.round(x*scale),Math.round(y*scale),cellWidth,cellHeight).data
    const cdf=new Float32Array(cellWidth*cellHeight)
    let total=0,minX=cellWidth,minY=cellHeight,maxX=0,maxY=0
    for(let i=0;i<cdf.length;i++){
      const x=i%cellWidth,y=Math.floor(i/cellWidth)
      const intensity=Math.max(0,rgb[i*4+2]/255-.10)
      if(intensity>.10){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}
      total+=intensity**1.45;cdf[i]=total
    }
    return {cellWidth,rgb,cdf,total,minX,minY,maxX,maxY}
  })
  for(let i=0;i<points.length;i+=4){
    let cursor=Math.random(), index=0
    while(index<cast.length && cursor>cast[index].share){cursor-=cast[index].share;index++}
    if(index===cast.length)continue
    const specimen=cast[index],{cellWidth,rgb,cdf,total,minX,minY,maxX,maxY}=cells[specimen.kind]
    if(specimen.kind<2){
      const {point,normal}=sampleSkeleton(specimen.kind)
      const u=point.x, dx=(u-.5)*specimen.width, dy=point.y*specimen.width, dz=point.z*specimen.width
      // A three-quarter view reveals the gap between the near and far ribs.
      const roll=specimen.kind===0?-.15:.12
      const tilt=.37
      points.set([specimen.x+dx*Math.cos(roll)-dy*Math.sin(roll),
        specimen.y+dx*Math.sin(roll)+dy*Math.cos(tilt)-dz*Math.sin(tilt),
        specimen.depth+dy*Math.sin(tilt)+dz*Math.cos(tilt),.50+.49*Math.random()],i)
      normals.set([normal.x,normal.y*Math.cos(tilt)-normal.z*Math.sin(tilt),normal.y*Math.sin(tilt)+normal.z*Math.cos(tilt),.65],i)
      motion.set([u,point.y,specimen.kind+1,index+1],i)
      const patina=90+Math.random()*49
      colors.set([patina*.76,patina*.92,patina,255],i)
      continue
    }
    const needle=Math.random()*total
    let lo=0,hi=cdf.length-1
    while(lo<hi){const mid=(lo+hi)>>1;if(cdf[mid]<needle)lo=mid+1;else hi=mid}
    const u=(lo%cellWidth+Math.random()-minX)/(maxX-minX)
    const v=(Math.floor(lo/cellWidth)+Math.random()-minY)/(maxY-minY)
    const brightness=rgb[4*lo+2]/255
    const thickness=Math.sqrt(Math.max(0,Math.sin(Math.PI*u)*Math.sin(Math.PI*v)))
    const angle=Math.random()*Math.PI*2
    const scale=specimen.width/(maxX-minX)
    points.set([specimen.x+(u-.5)*specimen.width,specimen.y+(.5-v)*(maxY-minY)*scale,
      specimen.depth+Math.sin(angle)*thickness*specimen.width*.08,.42+.58*brightness],i)
    normals.set([Math.cos(angle)*.66,Math.sin(angle)*.66,.751,.65],i)
    motion.set([u,v,specimen.kind+1,index+1],i)
    const depthLight=.66+(.16*Math.cos(angle))+.18*(specimen.depth+.32)/.6
    const j=lo*4
    colors.set([Math.min(255,(rgb[j]+12)*depthLight),Math.min(255,(rgb[j+1]+28)*depthLight),Math.min(255,(rgb[j+2]+37)*depthLight),255],i)
  }
}
