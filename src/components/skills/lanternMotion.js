const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

// Equal-mass circular shells. Resolve penetration and exchange momentum
// along the normal, with a little tangential energy transferred into spin.
function collide(a, b) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const distance = Math.hypot(dx, dy)
  const overlap = a.radius + b.radius - distance
  if (overlap <= 0 || !distance) return
  const nx = dx / distance
  const ny = dy / distance
  const approach = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
  const impulse = Math.max(0, approach) * 0.79
  for (const [body, sign] of [[a, -1], [b, 1]]) {
    body.x += sign * nx * overlap / 2
    body.y += sign * ny * overlap / 2
    body.vx += sign * nx * impulse
    body.vy += sign * ny * impulse
    body.spin += sign * nx * impulse * 0.45
  }
}

export function lanternMotion(root, flights, initialList, inventory) {
  const stage = root
  const rows = inventory ? [...inventory.children].filter(row=>row.matches('.skill-group')) : []
  // Leave the last group enough time to reach full opacity.
  const stagger = Math.min(.21, .7 / Math.max(1, rows.length - 1))
  let phase, elapsed, reveal, startReveal, floor
  const setPhase = (next) => {
    phase = stage.dataset.phase = next
  }
  function paintList(progress) {
    reveal = clamp(progress)
    rows.forEach((row, i) => {
      const progress=ease((reveal - i * stagger) / 0.28)
      row.style.opacity = progress
      row.style.clipPath = 'inset(0 0 '+(1-progress)*100+'% 0)'
    })
  }
  function settle(list) {
    setPhase(list ? 'list' : 'hang')
    paintList(+list)
    for (const f of flights) {
      f.button.removeAttribute('data-hooked')
      f.pivot.style.translate = ''
      f.pivot.style.transform = ''
      f.canvas.style.transform = ''
      f.body = null
    }
  }
  settle(initialList)

  function startLift(f) {
    const b = f.body
    const distance = Math.abs(b.y - b.homeY)
    // Start from the actual pose, including when reversing a fall.
    b.rotation %= 360
    if (Math.abs(b.rotation) > 180) b.rotation -= Math.sign(b.rotation) * 360
    b.launch = {
      x: b.x, y: b.y, rotation: b.rotation, scale: b.scale,
      duration: 0.8 + 2.35 * Math.sqrt(clamp(distance / 900)) + 0.12 * Math.sin(f.phase),
    }
  }

  function floatUp(f, dt) {
    const b = f.body, start = b.launch
    const t = clamp((elapsed - b.delay) / start.duration)
    // Already rising at the bottom edge. Slow down as the ring reaches the hook.
    const rise = clamp(t / 0.9)
    const remaining = (1 - rise) ** 2 * (1 + 1.52 * rise)
    const drift = Math.sin(Math.PI * t) ** 2 * Math.sin(8 * t + f.phase)
    const catchRing = Math.sin(Math.PI * ease((t - 0.87) / 0.13))
    const x = b.homeX + (start.x - b.homeX) * remaining + drift * b.radius * 0.58
    const y = b.homeY + (start.y - b.homeY) * remaining - catchRing * 6
    f.button.toggleAttribute('data-hooked', t >= 0.89)
    b.vx = (x - b.x) / dt
    b.vy = (y - b.y) / dt
    b.x = x
    b.y = y
    b.rotation = start.rotation * (1 - ease(t * 1.6)) - 7 * drift
    b.scale = 1 - (1 - start.scale) * remaining
    return t === 1
  }

  function switchTo(list, instant, origins) {
    if (instant) return settle(list)
    if (!origins && list === (phase === 'list' || phase === 'fall')) return
    const box = root.getBoundingClientRect()
    floor = Math.max(box.height, innerHeight - box.top) + 150
    elapsed = 0
    startReveal = reveal
    // Measure once per release. A mid-flight reversal keeps the current bodies.
    flights.forEach((f, i) => {
      if (f.body) {
        f.body.delay = 0
        f.body.vy *= 0.18
        if (list) {
          f.button.removeAttribute('data-hooked')
          f.body.spin += 240 * Math.sin(f.phase)
        } else startLift(f)
        return
      }
      const { canvas, button, pivot } = f
      const homeX = button.getBoundingClientRect().left - box.left + button.offsetWidth / 2
      const arm = canvas.offsetTop + canvas.offsetHeight / 2
      const homeY = button.getBoundingClientRect().top - box.top + pivot.offsetTop + arm
      const angle = f.angle * Math.PI / 180
      f.body = {
        homeX, homeY,
        x: list ? homeX - Math.sin(angle) * arm : homeX + Math.sin(f.phase) * 32,
        y: list ? homeY + (Math.cos(angle) - 1) * arm : Math.max(homeY + 220, innerHeight - box.top + 125 + homeY * 0.44),
        vx: (Math.random() - 0.5) * 250 - f.speed,
        vy: list ? Math.random() * 130 : 0,
        rotation: list ? f.angle : 0,
        spin: (Math.random() - 0.5) * (list ? 560 : 150),
        radius: canvas.offsetWidth * 0.38,
        scale: list ? 1 : 0.88,
        delay: list ? homeY / box.height * 0.21 + Math.random() * 0.09 : 0.05 + 0.42 * homeY / box.height + (i % 3) * 0.06,
      }
      const origin = origins?.get(button.getAttribute('aria-label'))
      if (origin) {
        const target = canvas.getBoundingClientRect()
        f.body.x = homeX + origin.left + origin.width / 2 - target.left - target.width / 2
        f.body.y = homeY + origin.top + origin.height / 2 - target.top - target.height / 2
        f.body.scale = origin.width / target.width
        f.body.delay = 0
      }
      if (!list) startLift(f)
    })
    setPhase(list ? 'fall' : 'lift')
  }

  function advance(dt) {
    if (phase === 'list') return false
    if (phase === 'hang') return true
    const falling = phase === 'fall'
    let attached = true
    const steps = falling ? Math.max(1, Math.ceil(dt * 120)) : 1
    const step = dt / steps
    for (let n = 0; n < steps; n++) {
      elapsed += step
      for (const f of flights) {
        const b = f.body
        if (!falling) {
          if (elapsed < b.delay || !floatUp(f, Math.max(step, 0.001))) attached = false
          continue
        }
        if (elapsed < b.delay) continue
        b.vy += 2.65 * floor * step
        b.x += b.vx * step
        b.y += b.vy * step
        b.rotation += b.spin * step
        b.scale += (1 - b.scale) * 7 * step
      }
      if (falling) {
        for (let i = 0; i < flights.length; i++) {
          const a = flights[i].body
          if (elapsed < a.delay) continue
          for (let j = i + 1; j < flights.length; j++) {
            const b = flights[j].body
            if (elapsed >= b.delay) collide(a, b)
          }
        }
      }
    }
    let distance = 0
    for (const f of flights) {
      const b = f.body
      const x = b.x - b.homeX
      const y = b.y - b.homeY
      distance += clamp(y / (floor * 0.73))
      f.pivot.style.transform = 'none'
      f.pivot.style.translate = x + 'px ' + y + 'px'
      f.canvas.style.transform = 'rotate(' + b.rotation + 'deg) scale(' + b.scale + ')'
      if (!falling) {
        f.angle = Math.max(-9, Math.min(9, b.rotation))
        f.speed = -b.vx * 0.2
      }
    }
    paintList(falling ? Math.max(reveal, distance / flights.length) : startReveal * (1 - ease(elapsed / 0.54)))
    if (falling ? flights.every((f) => f.body.y > floor) : attached) settle(falling)
    return phase !== 'list'
  }
  return { switchTo, advance, settle }
}
