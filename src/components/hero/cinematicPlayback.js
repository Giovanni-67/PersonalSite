// One direction, real-time playback. Scroll input only requests a state change.
// Spend 120 extra display frames on the walk, lift and fast change of grip.
// Keep the authored beat coordinates for camera placement and contact tests.
export const CINEMATIC_SECONDS = 18.9
export function performanceProgress(seconds) {
  if (seconds <= 6.5) return 0
  if (seconds >= 18.5) return cinematicProgress(16.5 + seconds - 18.5)
  const t = (seconds - 6.5) / 12
  return cinematicProgress(6.5 + 10 * t + .86 * t * (1 - t))
}
const BEATS = [[.03,0],[.5,120],[.6,160],[.735,206],[.8,222],[.855,240]]
export function cinematicProgress(seconds) {
  if (seconds <= 6.5) return 0
  if (seconds >= 16.9) return 1
  if (seconds >= 16.5) return Math.min(1,.855+(seconds-16.5)/.4*.145)
  const frame = (seconds - 6.5) * 24
  for (let i=1;i<BEATS.length;i++) {
    const [p0,f0]=BEATS[i-1], [p1,f1]=BEATS[i]
    if (frame <= f1) return p0+(p1-p0)*(frame-f0)/(f1-f0)
  }
  return Math.min(1,.855+(seconds-16.5)/.4*.145)
}
export function createPlayback() {
  let state='idle', seconds=0
  return {
    get state(){return state}, get seconds(){return seconds},
    request(ready){if(state==='idle')state=ready?'playing':'loading';return state},
    ready(){if(state==='loading')state='playing';return state},
    advance(dt){if(state==='playing'){seconds+=Math.max(0,dt);if(seconds>=CINEMATIC_SECONDS){seconds=CINEMATIC_SECONDS;state='complete'}}return state},
    finish(){state='complete';seconds=CINEMATIC_SECONDS},
    reset(){state='idle';seconds=0}
  }
}
