// World coordinates are composed for a 6.4 by 3.6 landscape frame.
const tau = 2 * Math.PI
const rand = Math.random
const bell = (v, width) => Math.exp(-v*v/(width*width))

export function ribbonPoint(t, bank, across = 0) {
  const x = (t-.5)*8
  const arc = bank===1 ? .74*Math.sin(t*7+.9)+.45 : -.94 + .32*x + .44*Math.sin(4*t+bank)
  const width = bank===1 ? .085 : .23
  return [x, arc+across*width*Math.cos(t*8+bank), .3*Math.sin(t*7+bank)+across*width*Math.sin(t*8+bank)]
}

function triangle(a,b,c) {
  let u=rand(),v=rand()
  if(u+v>1){u=1-u;v=1-v}
  return a.map((x,i)=>x+u*(b[i]-x)+v*(c[i]-x))
}

function marine(t,angle) {
  // Snout at x=0, caudal peduncle at x=1.8. All fins share body coordinates.
  const fins=[
    [[.70,.16,0],[.94,.50,0],[1.04,.12,0]],
    [[.44,-.04,.10],[.90,-.36,.41],[.82,-.09,.10]],
    [[.44,-.04,-.10],[.90,-.36,-.41],[.82,-.09,-.10]],
    [[1.68,0,0],[2.08,.39,0],[1.85,.02,0]],
    [[1.68,0,0],[1.91,-.24,0],[1.84,.02,0]],
    [[1.30,.06,0],[1.42,.17,0],[1.46,.04,0]]
  ]
  const choice=rand()
  if(choice<.125)return triangle(...fins[Math.floor(rand()*fins.length)])
  if(choice<.24)return [t*1.77,.012*Math.sin(t*5)+.014*Math.sin(t*220),.016*Math.cos(220*t)]
  if(choice<.34){ // Lower jaw and the pale lateral line above it
    const side=angle<Math.PI ? 1 : -1
    return [.055+t*.48,-.054-.089*Math.sin(t*Math.PI),side*(.042+.15*Math.sin(t*1.85))]
  }
  if(choice<.356)return [.255+.028*Math.cos(angle),.052+.024*Math.sin(angle),.163]
  if(choice>.64)angle=Math.round(angle/Math.PI*7)*Math.PI/7+(rand()-.5)*.065
  if(choice<.455) t=.26+Math.floor(rand()*5)*.025+.014*Math.sin(angle)
  const girth=Math.pow(Math.sin(Math.PI*t),.58)*(1.47-1.18*t)
  const jaw=t<.29 && Math.sin(angle)<-.12 ? -.032*Math.sin(Math.PI*t/.29) : 0
  return [t*1.8,.22*girth*Math.sin(angle)+jaw,.23*girth*Math.cos(angle)]
}

function ocean(u,v,group) {
  if(group<.43 || group>.79 && group<.91){
    const [x,y,z]=marine(u,v*tau)
    if(group<.43)return [.04+x*1.22,.60+y*1.22-.07*x,z*1.22]
    const i=Math.min(17,Math.floor((group-.79)/.12*18))
    const upper=i<8
    const scale=.12+.035*Math.sin(i*2)
    return [(upper?-2.55:1.02)+(i%5)*.29+x*scale,
      (upper?.93:-.89)+Math.sin(i*2.3)*.18+y*scale, -.3+(i%3)*.14+z*scale]
  }
  return current(u,v,group)
}

function current(u,v,group) {
  const x=(u-.5)*8
  const band=Math.floor(group*21)%3
  const spread=(v-.5)
  return [x,-1.05+.30*Math.sin(x*1.38+band*.45)+.14*x+spread*(.06+.24*Math.sin(x+band)**2)+.028*Math.sin(2.2*x+v*8),
    .35*Math.sin(x+band)+spread*.42]
}

function ridge(x, layer) {
  const center=[1.17,2.52,-1.55][layer]
  const detail=.08*Math.sin(x*8+layer)+.045*Math.sin(x*18+layer*2)+.024*Math.sin(x*41)
  return [-.19,-.68,-1.34][layer]+[1.43,.94,.55][layer]*Math.exp(-Math.abs(x-center)*1.36)+detail
}
function mountain(u,v,group) {
  if(group>.91)return current(u,v,group)
  const layer=Math.min(2,Math.floor(group/.91*3))
  const x=(u-.5)*8
  const slope=v**1.7
  const folds=.105*Math.sin(x*8+3*slope)*Math.sin(6*x-2*slope)
  return [x,ridge(x,layer)-slope*(.57+.22*Math.cos(4*x))+folds*slope,
    -.54+layer*.48+slope*.35]
}

export const environmentNames=['abyss','chrome','jade']
export function fillTargets(theme,positions,normals) {
  for(let i=0;i<positions.length;i+=4){
    const u=rand(),v=rand(),group=rand(),angle=tau*v
    let point
    if(group>.974)point=[(u-.5)*8,(v-.5)*4,(rand()-.5)*2]
    else if(theme==='abyss')point=ocean(u,v,group)
    else if(theme==='jade')point=mountain(u,v,group)
    else {
      const bank=Math.floor(group*3)
      point=ribbonPoint(u,bank,(v-.5)*3)
      const drift=(rand()-.5)*(.035+.29*bell(u-.73,.19))
      point[1]+=drift
      point[2]+=.15*Math.sin(angle)+drift
    }
    positions.set([...point,.36+.93*rand()**3],i)
    normals.set([Math.cos(angle)*.78,Math.sin(angle)*.78,.626],i)
    normals[i+3]=group
  }
}
