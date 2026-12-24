import { photoUrl } from '../../data/projectStudies'
import { useLayoutEffect, useRef } from 'react'
import { boundNode, integrate } from './skillNetwork'

export default function SkillGraph({ model, selected, related, choose, full }) {
  const board = useRef(null)
  const previous = useRef(new Map())
  const dragged = useRef(false)

  useLayoutEffect(() => {
    const root = board.current
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let nodes = [], links = [], active = null, width = 0, height = 0
    let frame = 0, visible = false, previousTime = 0, quietFrames = 0
    const buttons = [...root.querySelectorAll('[data-node]')]
    const lines = [...root.querySelectorAll('path')]

    function paint() {
      for (const n of nodes) {
        n.button.style.transform = `translate3d(${n.x.toFixed(2)}px,${n.y.toFixed(2)}px,0) translate(-50%,-12px)`
      }
      links.forEach(([a, b], index) => {
        const line = lines[index]
        const mid=(a.x+b.x)/2
        line.setAttribute('d', `M ${a.x} ${a.y} C ${mid} ${a.y}, ${mid} ${b.y}, ${b.x} ${b.y}`)

      })
    }

    function stop() {
      cancelAnimationFrame(frame)
      frame = previousTime = 0
    }

    function advance(now) {
      frame = 0
      const steps = previousTime ? Math.min(3, Math.floor((now - previousTime) / (1000 / 60))) : 1
      if (steps > 0) {
        previousTime = now - (previousTime ? (now - previousTime) % (1000 / 60) : 0)
        let change
        for (let step = 0; step < steps; step++) change = integrate(nodes, links, width, height, active?.node)
        quietFrames = change < .045 ? quietFrames + 1 : 0
        paint()
      }
      if (quietFrames < 6) schedule()
      else previousTime = 0
    }

    function schedule() {
      if (visible && !document.hidden && !motion.matches && !frame) frame = requestAnimationFrame(advance)
    }

    function layout() {
      const box = root.getBoundingClientRect()
      width = box.width
      height = box.height
      if (!width || !height) return
      const remembered = previous.current
      nodes = buttons.map(button => {
        const id = button.dataset.node
        let [u, v] = model.anchors.get(id)
        if(selected){
          if(id===selected){u=.49;v=.43}
          else if(related.has(id)){
            const peers=buttons.filter(b=>related.has(b.dataset.node))
            const angle=(peers.indexOf(button)/peers.length)*Math.PI*2-.85
            u=.5+.34*Math.cos(angle);v=.46+.30*Math.sin(angle)
          }else{u=u<.5?u*.46:.76+(u-.5)*.46}
        }
        const old = remembered.get(id)
        const n = { id, button, width: button.offsetWidth, height: button.offsetHeight,
          x: u * width, y: v * height, vx: 0, vy: 0 }
        boundNode(n, width, height)
        n.ax = n.x
        n.ay = n.y
        if (old && !motion.matches) {
          n.x = old.x * width
          n.y = old.y * height
          boundNode(n, width, height)
        }
        return n
      })
      const byId = new Map(nodes.map(n => [n.id, n]))
      links = model.edges.map(edge => {
        const a = byId.get(edge.source), b = byId.get(edge.target)
        return [a, b, Math.hypot(a.ax - b.ax, a.ay - b.ay)]
      })
      if (!remembered.size || motion.matches) {
        for (let i = 0; i < 90; i++) integrate(nodes, links, width, height)
      }
      quietFrames = 0
      paint()
      schedule()
    }

    function down(event) {
      const button = event.target.closest('[data-node]')
      if (!button || !event.isPrimary || event.button !== 0) return
      const node = nodes.find(n => n.id === button.dataset.node)
      const bounds = root.getBoundingClientRect()
      const dx = event.clientX - bounds.left - node.x, dy = event.clientY - bounds.top - node.y
      active = { node, id: event.pointerId, dx, dy, startX: event.clientX, startY: event.clientY, bounds, vx: 0, vy: 0, time: event.timeStamp }
      dragged.current = false
      button.setPointerCapture(event.pointerId)
    }

    function move(event) {
      if (!active || active.id !== event.pointerId) return
      if (!dragged.current && Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < 4) return
      dragged.current = true
      const { node, bounds } = active
      node.button.dataset.dragging = 'true'
      const x = node.x, y = node.y
      node.x = event.clientX - bounds.left - active.dx
      node.y = event.clientY - bounds.top - active.dy
      boundNode(node, width, height)
      const dt = Math.max(8, event.timeStamp - active.time)
      active.vx = Math.max(-12, Math.min(12, (node.x - x) * 16 / dt))
      active.vy = Math.max(-12, Math.min(12, (node.y - y) * 16 / dt))
      active.time = event.timeStamp
      quietFrames = 0
      paint()
      schedule()
    }

    function release(event) {
      if (!active || (event.pointerId !== undefined && active.id !== event.pointerId)) return
      const { node, id, vx, vy, time } = active
      active = null
      delete node.button.dataset.dragging
      if (node.button.hasPointerCapture(id)) node.button.releasePointerCapture(id)
      if (!dragged.current) return
      if (motion.matches) layout()
      else {
        if (event.timeStamp - time < 100) {
          node.vx = vx
          node.vy = vy
        }
        quietFrames = 0
        schedule()
      }
    }

    function visibility() {
      if (!visible || document.hidden) {
        release({})
        stop()
      } else schedule()
    }
    function motionChange() {
      stop()
      layout()
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      visibility()
    })
    const size = new ResizeObserver(layout)
    intersection.observe(root)
    size.observe(root)
    layout()
    root.addEventListener('pointerdown', down)
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerup', release)
    root.addEventListener('pointercancel', release)
    root.addEventListener('lostpointercapture', release)
    document.addEventListener('visibilitychange', visibility)
    motion.addEventListener('change', motionChange)
    return () => {
      release({})
      stop()
      if (width && height) previous.current = new Map(nodes.map(n => [n.id, { x: n.x / width, y: n.y / height }]))
      intersection.disconnect()
      size.disconnect()
      root.removeEventListener('pointerdown', down)
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerup', release)
      root.removeEventListener('pointercancel', release)
      root.removeEventListener('lostpointercapture', release)
      document.removeEventListener('visibilitychange', visibility)
      motion.removeEventListener('change', motionChange)
    }
  }, [model, selected, related])

  return <div className={'skill-map' + (full ? ' skill-map--full' : '')} ref={board}
    style={{ '--node-count': model.nodes.length }} role="group" aria-label="Interactive skills network">
    <svg className="skill-map__wires" aria-hidden="true">
      {model.edges.map(({ source, target }) => <path key={source + target}
        className={selected && (source === selected || target === selected) ? 'is-connected' : selected ? 'is-secondary' : undefined} />)}
    </svg>
    {model.nodes.map(node => <button type="button" key={node.id} data-node={node.id}
      className={'skill-map__node' + (node.project ? ' is-project' : '') + (selected && selected !== node.id && !related.has(node.id) ? ' is-secondary' : '')}
      aria-label={node.project?.title || node.label} aria-pressed={selected === node.id}
      onClick={event => {
        if (event.detail === 0 || !dragged.current) choose(node.id)
        dragged.current = false
      }}>
      {node.project && <img draggable={false} src={photoUrl(node.project,true)} alt="" />}
      <span className="skill-map__label">{node.label}</span>
    </button>)}
  </div>
}
