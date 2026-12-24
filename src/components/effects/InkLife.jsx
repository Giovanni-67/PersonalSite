import usePhone from '../../hooks/usePhone'
import { useEffect, useRef } from 'react'
import { drawDragon } from './inkDragon'
import { ButterflyLovers, LotusRider, MagpieBridge, MarkedBoat, Monks, WaitingFarmer } from './InkStories'
import { Panda } from './RiverAnimals'
import './InkLife.css'

// One cameo per timeline entry, in the same order as the painted river.
const riverChapters = [
  { Cameo: LotusRider, progress: 0 },
  { Cameo: WaitingFarmer, progress: .25 },
  { Cameo: Panda, progress: .5 },
  { Cameo: Dragon, progress: 1 },
]
export const riverChapterProgress = index => riverChapters[index]?.progress ?? 0

function Dragon() {
  return <canvas className="ink-dragon" width="720" height="260" />
}

function Flight() {
  return (
    <svg viewBox="0 0 210 88" className="ink-flight" fill="currentColor">
      {[[9, 21, .64], [43, 27, .86], [71, 54, .7], [98, 18, .63], [131, 39, 1]].map(([x, y, scale], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`} style={{ '--beat': -i * 0.42 + 's' }}>
          <path d="M0 3L20 0Q26 -3 33 -1Q40 0 46 -5Q49 -7 52 -5L61 -4L50 -3Q45 -4 39 1Q31 5 20 2L4 5L17 2Z" />
          <path className="ink-wing far" d="M23 1C32 -12 36 -14 46 -18Q45 -14 40 -12L43 -12Q37 -11 30 1Z" />
          <path className="ink-wing" d="M31 1C26 -18 19 -16 3 -23L9 -18L2 -20Q6 -16 13 -14L8 -15Q12 -11 18 -11Q20 -1 26 1Z" />
        </g>
      ))}
    </svg>
  )
}

function Leaves() {
  return [0, 1, 2, 3, 4, 5].map(i => (
    <svg className="ink-leaf" viewBox="0 0 45 16" key={i} style={{ '--i': i }}>
      <path fill="currentColor" d="M0 16Q5 11 9 10C18 1 31 3 45 0C32 6 28 13 10 11Q4 14 0 16Z" />
    </svg>
  ))
}

export default function InkLife({ scene, chapter }) {
  const phone = usePhone()
  const Cameo = riverChapters[chapter]?.Cameo
  const layer = useRef(null)
  useEffect(() => {
    const root = layer.current
    const dragon = root.querySelector('canvas')
    const ctx = dragon?.getContext('2d')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false, frame, flight, last = -Infinity
    function animate(now) {
      // Follow the flight's own clock so pausing preserves the shape of the body.
      // A motion preference change can replace the CSS animation after the media event.
      if (!flight || flight.playState === 'idle') flight = dragon.getAnimations()[0]
      const progress = flight?.effect.getComputedTiming().progress
      if (progress != null && progress < 0.60 && now - last > 33) {
        drawDragon(ctx, flight.currentTime / 1000, document.documentElement.dataset.theme === 'dark')
        last = now
      }
      frame = requestAnimationFrame(animate)
    }
    function update() {
      const running = visible && !document.hidden && !motion.matches
      root.toggleAttribute('data-playing', running)
      cancelAnimationFrame(frame)
      if (running && ctx) {
        flight = null
        frame = requestAnimationFrame(animate)
      }
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries.at(-1).isIntersecting
      update()
    })
    observer.observe(root)
    document.addEventListener('visibilitychange', update)
    motion.addEventListener('change', update)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
      motion.removeEventListener('change', update)
    }
  }, [])
  return (
    <div className={'ink-life ink-' + scene} ref={layer} aria-hidden="true">
      {!phone && scene === 'peaks' && <Monks />}
      {scene === 'pass' && <div className="workshop-light" />}
      {scene === 'lake' && <><MagpieBridge /><MarkedBoat /></>}
      {scene === 'river' && Cameo && <Cameo />}
      {scene === 'grove' && <><Leaves /><ButterflyLovers /></>}
      {['peaks', 'lake'].includes(scene) && <Flight />}
    </div>
  )
}
