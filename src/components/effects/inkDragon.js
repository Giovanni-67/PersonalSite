// A single tapered brush silhouette. Each point follows the same path as
// the head with a delay, so the wave travels out through the tail.
const head = new Path2D(`
  M20 -5Q7 -12 -3 -8L-18 -16L-13 -9L-21 -10L-15 -5L-24 1L-35 0L-38 6L-33 11L-14 8
  Q-19 15 -34 14Q-25 23 -8 15L-10 24L4 14L1 24L16 11L28 17L23 8L39 9L25 -2L42 -9
  Q27 -7 18 -14L31 -17Q11 -17 7 -22Z
  M-7 -5Q-2 -21 20 -27L26 -37L25 -28L44 -34L31 -26L43 -25Q5 -23 0 -4Z
  M-11 -8Q-13 -26 3 -31L5 -40L8 -33L20 -41L15 -32Q-7 -29 -6 -7Z`)
const foot = new Path2D('M-5 0L-16 18L-10 31L-23 28L-31 34L-23 31L-29 39L-20 33L-22 42L-15 34L-6 35L-8 23L-1 26L-6 18L6 4Z')

export function drawDragon(ctx, time, night) {
  const ink = night ? '#ebc990' : '#483425'
  const shine = night ? '#392d20' : '#ffdfa3'
  ctx.clearRect(0, 0, 720, 260)
  ctx.fillStyle = ctx.strokeStyle = ink
  const wave = x => 126 + 56 * Math.sin(x / 57 - time * 1.65) + 10 * Math.sin(x / 35 - time * 2.1)
  const spine = Array.from({ length: 151 }, (_, i) => {
    const x = 88 + 4 * i
    const a = Math.atan((wave(x + 1) - wave(x - 1)) / 2)
    const r = (13 + 3 * Math.sin(i / 23)) * (1 - (i / 150) ** 2)
    return { x, y: wave(x), a, r }
  })
  function edge({ x, y, a, r }, amount) {
    ctx.lineTo(x - Math.sin(a) * r * amount, y + Math.cos(a) * r * amount)
  }
  ctx.beginPath()
  spine.forEach((p, i) => edge(p, i % 3 ? -1 : -1.52))
  for (let i = 150; i >= 0; i--) edge(spine[i], 1)
  ctx.fill()
  for (const i of [15, 23, 78, 87]) {
    const p = spine[i]
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.a * 0.6 + Math.sin(time * 1.65 - i / 14) * 0.32)
    ctx.scale(i === 23 || i === 87 ? -1 : 1, 1)
    ctx.fill(foot)
    ctx.restore()
  }
  ctx.save()
  ctx.strokeStyle = shine
  ctx.lineWidth = 1.6
  ctx.beginPath()
  spine.forEach(p => edge(p, .53))
  ctx.stroke()
  ctx.restore()
  ctx.save()
  ctx.translate(spine[0].x, spine[0].y)
  ctx.rotate(spine[0].a * .55)
  ctx.fill(head)
  ctx.beginPath()
  ctx.lineWidth = 2
  const curl = 8 * Math.sin(time * 2)
  ctx.moveTo(-32, 5)
  ctx.bezierCurveTo(-82, 2, -56, -43, -23, -32 + curl)
  ctx.moveTo(-32, 7)
  ctx.bezierCurveTo(-76, 19, -45, 54, -17, 36 + curl)
  ctx.stroke()
  ctx.fillStyle = shine
  ctx.fill(new Path2D('M-16 -3L-5 -5Q-9 4 -16 -3Z'))
  ctx.restore()
}
