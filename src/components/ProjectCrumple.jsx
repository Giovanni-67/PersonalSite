import { useRef } from 'react'
import PaperCrumple from './PaperCrumple'
import './ProjectCrumple.css'

export default function ProjectCrumple({ snapshot, onReady, onDone }) {
  const control = useRef(null), layer = useRef(null), started = useRef(false)
  const ready = async () => {
    if (started.current) return
    started.current = true
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    if (!layer.current) return
    onReady()
    control.current?.crumple()
    await new Promise(resolve => setTimeout(resolve, 1400))
    if (!layer.current) return
    await layer.current.animate([
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: 'translate(110vw,-35vh) rotate(35deg)' },
    ], { duration: 450, easing: 'cubic-bezier(.6,0,1,.6)', fill: 'forwards' }).finished.catch(() => {})
    onDone()
  }
  return <div ref={layer} className="project-crumple" aria-hidden="true">
    <PaperCrumple src={snapshot.src} alt="Project page" width={snapshot.width} height={snapshot.height}
      sceneHeight={snapshot.height} edgePadding={0} controlRef={control} onReady={ready} onError={onDone}
      releaseBehavior="restore" crumpleAmount={0.95} compactScale={0.62} crumpleDuration={1.05} releaseDuration={0.4}
      foldCount={8} foldSharpness={0.35} wrinkleDepth={0.35} creaseStrength={0.12}
      paperColor={snapshot.paperColor} paperTexture={0.03} draggable returnToOrigin />
  </div>
}
