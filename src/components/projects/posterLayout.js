const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const smoothstep = (a, b, v) => {
  const t = clamp((v-a)/(b-a), 0, 1)
  return t*t*(3-2*t)
}
// All poster artwork, including CTA lettering, uses 800×1200 paper UVs.
// This hit region encloses the lettering, not an unrelated viewport offset.
export const CTA_UV = { left: .55, right: .885, top: .81, bottom: .92 }
export const CTA_TEXT = 'Click'
export const stackText = project => (project.posterStack ?? project.stack).join(' / ') + (project.status ? ' · ' + project.status : '')
export function projectPoint(state, index, u, v) {
  const { width, height, radius, halfHeight, arc, step, position, velocity, wind, windIndex } = state
  // Match the actual vertex shader, including lower drift and velocity deformation.
  const a = (index-position)*step+(u-.5)*arc
  const cos = Math.cos(a), k = 3.8/(4.8-cos)
  let x = Math.sin(a)*radius*k
  let y = ((v-.5)*halfHeight*2-radius*.10*(1-cos))*k
  y = -halfHeight+(y+halfHeight)*smoothstep(0,.125,v)
  y += clamp(velocity/3,-1,1)*(u-.5)*Math.sin(v*Math.PI)*halfHeight*.055
  if(index === windIndex) x += wind*clamp(.5+y/(2*halfHeight),0,1)**1.55
  return {x: width/2+x, y: height/2+y}
}
export function projectCTA(state, index) {
  const points=[]
  for (const u of [CTA_UV.left,(CTA_UV.left+CTA_UV.right)/2,CTA_UV.right]) {
    for (const v of [CTA_UV.top,(CTA_UV.top+CTA_UV.bottom)/2,CTA_UV.bottom]) points.push(projectPoint(state,index,u,v))
  }
  const xs=points.map(p=>p.x), ys=points.map(p=>p.y)
  const left=Math.min(...xs),top=Math.min(...ys)
  return {left,top,width:Math.max(...xs)-left,height:Math.max(...ys)-top}
}
