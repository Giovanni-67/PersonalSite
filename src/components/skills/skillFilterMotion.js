import { lanternMotion } from './lanternMotion'

function lamps(root) {
  return [...root.querySelectorAll('.skill-lantern canvas')].map((canvas,i)=>({
    canvas, pivot:canvas.parentElement, button:canvas.closest('button'),
    phase:i*2.4, angle:0, speed:0
  }))
}

export function capture(root,list) {
  const origins=new Map()
  for(const {button,canvas} of lamps(root)){
    const rect=canvas.getBoundingClientRect()
    const copy=canvas.cloneNode()
    copy.getContext('2d').drawImage(canvas,0,0)
    origins.set(button.getAttribute('aria-label'),{rect,copy})
  }
  if(list)for(const canvas of root.querySelectorAll('[data-flight]')){
    origins.set(canvas.dataset.flight,{rect:canvas.getBoundingClientRect()})
  }
  return {list,origins,height:root.offsetHeight}
}

export function animateChange(root,source,list) {
  if(list&&source.list)return
  const animations=[]
  const play=(node,frames,timing)=>animations.push(node.animate(frames,timing))
  const incoming=lamps(root)
  const box=root.getBoundingClientRect()
  const layer=document.createElement('div')
  layer.inert=true
  layer.setAttribute('aria-hidden','true')
  layer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:clip;z-index:2'
  layer.style.height=Math.max(source.height,box.height,innerHeight-box.top)+'px'
  root.append(layer)
  const shared=new Set(incoming.map(f=>f.button.getAttribute('aria-label')))
  const falling=[]
  for(const [name,{rect,copy}] of source.origins){
    if(!copy||shared.has(name)||rect.top>innerHeight+100)continue
    const holder=document.createElement('div')
    holder.style.cssText='position:absolute;left:'+(rect.left-box.left)+'px;top:'+(rect.top-box.top)+'px;width:'+rect.width+'px;height:'+rect.height+'px'
    copy.style.cssText='display:block;width:100%;height:100%'
    copy.dataset.flight=name
    holder.append(copy)
    layer.append(holder)
    falling.push({button:holder,pivot:holder,canvas:copy,phase:falling.length*2.4,angle:0,speed:0})
  }
  let frame
  function finish(){
    cancelAnimationFrame(frame)
    for(const a of animations)a.cancel()
    layer.remove()
    delete root.dataset.catching
    delete root.dataset.phase
    for(const row of root.querySelectorAll('.skill-group')){row.style.opacity='';row.style.clipPath=''}
    for(const f of incoming){
      f.pivot.style.translate=''
      f.pivot.style.transform=''
      f.canvas.style.transform=''
      f.button.removeAttribute('data-hooked')
    }
  }
  if(list||source.list){
    const stage=list?layer:root
    const physics=lanternMotion(stage,list?falling:incoming,source.list,list?root:null)
    physics.switchTo(list,false,list?undefined:new Map([...source.origins].map(([name,value])=>[name,value.rect])))
    let last=performance.now()
    function tick(now){
      physics.advance(Math.max(.001,Math.min(.05,(now-last)/1000)))
      last=now
      if(['fall','lift'].includes(stage.dataset.phase))frame=requestAnimationFrame(tick)
      else finish()
    }
    tick(last)
  }else{
    falling.forEach(({canvas},i)=>play(canvas,[{},{
      transform:'translate('+28*Math.sin(i)+'px,'+(innerHeight+150)+'px) rotate('+(i%2?-95:110)+'deg)'
    }],{duration:190,delay:Math.min(i,6)*7,easing:'cubic-bezier(.45,0,.95,.5)',fill:'forwards'}))
    const timing={duration:465,delay:falling.length?235:0,fill:'backwards'}
    root.dataset.catching='true'
    const low=Math.min(52,box.width*.065)
    const rebound=[
      {transform:'translateY('+(low+13)+'px)',offset:.45,easing:'ease-out'},
      {transform:'translateY('+(low-9)+'px)',offset:.54,easing:'ease-in-out'},
      {transform:'none'}
    ]
    for(const cord of root.querySelectorAll('.skill-gold-cord')){
      play(cord,[{transform:'translateY('+low+'px) scaleX(0)',opacity:0},
        {transform:'translateY('+low+'px)',opacity:1,offset:.34},...rebound],timing)
    }
    for(const {button,canvas} of incoming){
      const from=source.origins.get(button.getAttribute('aria-label'))?.rect
      const to=canvas.getBoundingClientRect()
      const x=from?from.left-to.left:0
      const y=from?from.top-to.top:-button.offsetHeight
      play(button,[{transform:'translate('+x+'px,'+y+'px)',easing:'cubic-bezier(.46,0,.84,.52)'},...rebound],timing)
    }
    animations.at(-1).onfinish=finish
  }
  return finish
}
