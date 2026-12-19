import { Euler, Quaternion } from 'three'

// Preserve the footfalls and final contact. Borrow time from the long
// overhead hold so the change of grip and extension have room to breathe.
const beats = [
  [0, 0],
  [120, 120],
  [136, 136],
  [156, 155],
  [172, 172],
  [184, 185],
  [196, 200],
  [205, 209],
  [218, 219],
  [232, 232],
  [240, 240],
]
export function performanceFrame(frame) {
  const i = beats.findIndex(([time]) => time >= frame)
  if (i < 1) return frame
  const [a, u] = beats[i - 1],
    [b, v] = beats[i]
  const t = (frame - a) / (b - a)
  const slope = (j) => {
    if (j === 0 || j === beats.length - 1 || beats[j][0] >= 232) return 1
    const [x, y] = beats[j - 1],
      [z, w] = beats[j + 1]
    return (w - y) / (z - x)
  }
  return u + (v - u) * t * t * (3 - 2 * t) + (b - a) * t * (1 - t) * ((1 - t) * slope(i - 1) - t * slope(i))
}

// The baked rig has abrupt elbow and clavicle snaps, particularly around
// frames 154 and 209. Filter rotations on the unit sphere once at load time.
// The shoulder leads, followed by the elbow and finally the free wrist.
export function smoothPerformance(clip) {
  const arc = new Euler(), offset = new Quaternion()
  const q = new Quaternion(),
    sample = new Quaternion()
  for (const track of clip.tracks) {
    const prop = track.name === 'Weapon.quaternion'
    if (!prop && (
      !/mixamorig(Spine|Neck|Head|Left|Right)/.test(track.name) ||
      !/(Shoulder|Arm|Hand|Spine[12]?|Neck|Head)\.quaternion$/.test(track.name)
    ))
      continue
    const source = track.values.slice()
    const shoulder = track.name.includes('Shoulder')
    const free = track.name.includes('Left')
    const fps = (track.times.length - 1) / track.times.at(-1)
    for (let i = 0; i < track.times.length; i++) {
      const frame = track.times[i] * 24
      // Keep the two-handed hold close to the original grip. The trailing
      // arm can follow through after release, independently of the right.
      const release = Math.min(1, Math.max(0, (frame - 201) / 6))
      const follow = free * release
      const blend = Math.min(1, frame / 6, (240 - frame) / 5, Math.max(0, (232 - frame) / 7))
      if (blend <= 0) continue
      const overhead = Math.min(1, Math.max(0, (frame - 145) / 20))
      const spread = (shoulder ? 2.2 : 1.65) + follow * 0.55 + overhead * 1.4
      const lead = shoulder
        ? 0.65
        : track.name.includes('ForeArm')
          ? -0.37 * follow
          : track.name.includes('Hand')
            ? -1.25 * follow
            : 0
      const step = fps / 24
      let total = 0
      const radius = frame < 145 ? 5 : 9
      for (let j = -radius; j <= radius; j++) {
        const k = Math.max(0, Math.min(track.times.length - 1, Math.round(i + step * (j + lead))))
        const weight = Math.exp(-0.5 * (j / spread) ** 2)
        total += weight
        sample.fromArray(source, k * 4)
        if (j === -radius) q.copy(sample)
        else q.slerp(sample, weight / total)
      }
      sample
        .fromArray(source, i * 4)
        .slerp(q, blend)
        .normalize()

      // Add a continuous lean into the catch, a counter-turn under load,
      // then let the released elbow fold before the wrist settles.
      const pulse = (start, end) => frame <= start || frame >= end ? 0 :
        Math.sin(Math.PI * (frame - start) / (end - start)) ** 2
      const plant = pulse(120, 167)
      const load = pulse(155, 211)
      const drive = pulse(199, 232)
      const bone = track.name.split('.')[0].replace('mixamorig', '')
      arc.set(0, 0, 0)
      if (bone === 'Spine' || bone === 'Spine1')
        arc.set(0.048 * plant - 0.037 * load + 0.058 * drive, -0.055 * load + 0.041 * drive, 0.029 * (load - plant))
      if (bone === 'Head')
        arc.set(0.085 * pulse(123, 156) + 0.11 * load - 0.055 * drive, 0.12 * load - 0.09 * plant, -0.065 * load)
      if (bone === 'LeftShoulder') arc.set(0.04 * drive, 0, -0.09 * drive)
      if (bone === 'LeftArm') arc.set(0.11 * drive, -0.17 * pulse(205, 231), 0.07 * drive)
      if (bone === 'LeftForeArm') arc.set(0.08 * drive, 0.1 * drive, -0.31 * pulse(207, 232))
      if (bone === 'LeftHand') arc.set(-0.16 * pulse(211, 232), 0.18 * drive, 0.1 * drive)
      // Let the weight pass across the planted foot. Counter-rotate the
      // rib cage and let the head and the carrying elbow follow later.
      if (!prop && frame < 146) {
        const phase = frame * Math.PI / 30
        const stride = Math.min(1, frame / 9, (146 - frame) / 22)
        const swing = delay => stride * Math.sin(phase - delay)
        const roll = stride * Math.sin(2 * phase - 0.6)
        if (bone === 'Spine') arc.set(.018 * roll, .058 * swing(-.35), -.042 * swing(.18))
        if (bone === 'Spine1') arc.set(.012 * roll, .035 * swing(0), -.022 * swing(.4))
        if (bone === 'Head') arc.set(-.025 * roll, -.067 * swing(.26), .046 * swing(.52))
        if (bone === 'RightShoulder') arc.set(.025 * roll, .05 * swing(.27), .033 * swing(.4))
        if (bone === 'RightForeArm') arc.set(.035 * roll, .055 * swing(.5), .073 * swing(.32))
        if (bone === 'LeftForeArm') arc.z -= .11 * swing(.45)
        if (bone === 'LeftHand') arc.x += .13 * swing(.82)
      }
      sample.multiply(offset.setFromEuler(arc)).normalize().toArray(track.values, i * 4)
    }
  }
}
