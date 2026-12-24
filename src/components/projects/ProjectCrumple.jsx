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
    await layer.current.animate([
      { transform: 'scale(1.06)', opacity: .6 },
      { transform: 'scale(1)', opacity: 1 },
    ], { duration: 85, easing: 'ease-out' }).finished.catch(() => {})
    if (!layer.current) return
    control.current?.crumple()
    await new Promise(resolve => setTimeout(resolve, 335))
    if (!layer.current) return
    await layer.current.animate([
      { transform: 'translate(0,0) rotate(0deg)' },
      { transform: 'translate(110vw,-35vh) rotate(35deg)' },
    ], { duration: 215, easing: 'cubic-bezier(.6,0,1,.6)', fill: 'forwards' }).finished.catch(() => {})
    if (layer.current) onDone()
  }
  return <div ref={layer} className="project-crumple" style={{left: snapshot.left, top: snapshot.top, width: snapshot.width, height: snapshot.height}} aria-hidden="true">
    <PaperCrumple src={snapshot.src} backSrc={snapshot.backSrc} alt="" width={snapshot.width} height={snapshot.height}
      sceneHeight={snapshot.height} edgePadding={0} controlRef={control} onReady={ready} onError={onDone}
      releaseBehavior="restore" crumpleAmount={0.95} compactScale={0.76} crumpleDuration={0.42} shadow={false} detail={48} releaseDuration={0.4}
      foldCount={10} foldSharpness={0.52} wrinkleDepth={0.52} creaseStrength={0.12}
      paperTexture={0.018} draggable={false} />
  </div>
}
