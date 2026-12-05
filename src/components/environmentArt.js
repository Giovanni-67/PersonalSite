import * as T from 'three'

import { fillMarineField } from './marineField'

const artworkURL=name=>import.meta.env.BASE_URL+'assets/environments/'+name+'.webp'

// Importance sampling assigns more simulated mass to lit anatomy, ridge lines and glass edges.
export async function prepareArt(name, count, cancelled) {
  const image=new Image()
  image.src=artworkURL(name)
  await image.decode()
  if(cancelled())return null
  const canvas=document.createElement('canvas')
  canvas.width=720;canvas.height=405
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0,720,405)
  const pixels=ctx.getImageData(0,0,720,405).data
  const cdf=new Float32Array(720*405)
  let total=0
  for(let i=0;i<cdf.length;i++){
    const j=i*4
    const light=Math.max(pixels[j],pixels[j+1],pixels[j+2])/255
    total+=.0008+light**2.5
    cdf[i]=total
  }
  const points=new Float32Array(count*4),grains=new Float32Array(count*4),colors=new Uint8Array(count*4)
  for(let i=0;i<count;i++){
    const needle=Math.random()*total
    let lo=0,hi=cdf.length-1
    while(lo<hi){const mid=(lo+hi)>>1;if(cdf[mid]<needle)lo=mid+1;else hi=mid}
    const j=lo*4,k=i*4,u=(lo%720+Math.random())/720,v=1-(Math.floor(lo/720)+Math.random())/405
    const angle=Math.random()*Math.PI*2
    const relief=.12*Math.sin(u*12+v*6)
    points.set([(u-.5)*6.4,(v-.5)*3.6,relief,.35+.85*Math.random()**2],k)
    grains.set([.64*Math.cos(angle),.64*Math.sin(angle),.768,.65],k)
    colors.set([pixels[j],pixels[j+1],pixels[j+2],255],k)
  }
  const motion=new Float32Array(count*4)
  if(name==='abyss')await fillMarineField(points,grains,colors,motion)
  const surface=new T.Texture(image)
  surface.needsUpdate=true
  return {points,grains,colors,surface,motion}
}
