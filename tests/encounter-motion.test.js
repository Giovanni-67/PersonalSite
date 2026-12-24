import test from 'node:test'
import assert from 'node:assert/strict'
import { performanceFrame, smoothPerformance } from '../src/components/hero/encounterMotion.js'
import { Quaternion, QuaternionKeyframeTrack, Vector3 } from 'three'

test('motion retiming moves forward and preserves the walking and contact frames', () => {
  let last = -1
  for (let i = 0; i <= 960; i++) {
    const frame = i / 4
    const sample = performanceFrame(frame)
    assert.ok(sample > last)
    if (frame <= 120 || frame >= 232) assert.ok(Math.abs(frame - sample) < 1e-6)
    last = sample
  }
})
test('a sudden elbow rotation is distributed across frames without affecting leg motion', () => {
  const times = Array.from({ length: 241 }, (_, i) => i / 24)
  const axis = new Vector3(1, 0, 0)
  const values = times.flatMap((_, i) => new Quaternion().setFromAxisAngle(axis, i < 209 ? 0 : 1).toArray())
  const arm = new QuaternionKeyframeTrack('mixamorigLeftForeArm.quaternion', times, values)
  const leg = new QuaternionKeyframeTrack('mixamorigLeftLeg.quaternion', times, values)
  const original = leg.values.slice()
  smoothPerformance({ tracks: [arm, leg] })
  assert.deepEqual(leg.values, original)
  const angle = (i) => new Quaternion().angleTo(new Quaternion().fromArray(arm.values, i * 4))
  assert.ok(angle(208) > 0 && angle(209) - angle(208) < 0.5 && angle(212) > 0.9)
})
