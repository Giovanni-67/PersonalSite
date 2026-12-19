import test from 'node:test'
import assert from 'node:assert/strict'
import { createPlayback, cinematicProgress, performanceProgress, CINEMATIC_SECONDS } from '../src/components/hero/cinematicPlayback.js'

test('cinematic waits for readiness, advances only while playing, and resets for replay', () => {
  const playback = createPlayback()
  assert.equal(playback.state, 'idle')
  playback.advance(5)
  assert.equal(playback.seconds, 0)
  assert.equal(playback.request(false), 'loading')
  playback.advance(5)
  assert.equal(playback.seconds, 0)
  assert.equal(playback.ready(), 'playing')
  playback.advance(3)
  assert.equal(playback.seconds, 3)
  playback.request(true)
  assert.equal(playback.seconds, 3)
  playback.advance(CINEMATIC_SECONDS)
  assert.equal(playback.state, 'complete')
  assert.equal(playback.seconds, CINEMATIC_SECONDS)
  playback.reset()
  assert.equal(playback.state, 'idle')
  assert.equal(playback.seconds, 0)
  assert.equal(playback.request(true), 'playing')
})

test('cinematic progress preserves door lead-in and advances the authored ten-second performance', () => {
  assert.equal(cinematicProgress(0), 0)
  assert.equal(cinematicProgress(6.5), 0)
  assert.equal(cinematicProgress(11.5), .5)
  assert.equal(cinematicProgress(16.5), .855)
  assert.equal(cinematicProgress(CINEMATIC_SECONDS), 1)
  let previous = 0
  for (let t = 0; t <= CINEMATIC_SECONDS; t += .01) {
    const progress = cinematicProgress(t)
    assert.ok(progress >= previous)
    assert.ok(progress >= 0 && progress <= 1)
    previous = progress
  }
})

test('longer render keeps the door lead-in and full ending', () => {
  assert.equal(performanceProgress(6.5), 0)
  assert.ok(performanceProgress(16.5) < .855)
  assert.equal(performanceProgress(18.5), .855)
  assert.equal(performanceProgress(CINEMATIC_SECONDS), 1)
  for (let frame = 1; frame <= 744; frame++) {
    const t = 6.5 + frame / 60
    assert.ok(performanceProgress(t) > performanceProgress(t - 1 / 60))
  }
})
