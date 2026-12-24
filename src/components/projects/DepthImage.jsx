import { useEffect, useRef } from 'react'
import './DepthImage.css'

export default function DepthImage({ src, alt = '', contain = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const window = ref.current, host = window.parentElement
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const reset = () => { window.style.setProperty('--depth-x', '0px'); window.style.setProperty('--depth-y', '0px') }
    const move = event => {
      if (motion.matches || event.pointerType === 'touch') return
      const rect = host.getBoundingClientRect()
      const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1))
      const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1))
      window.style.setProperty('--depth-x', `${-x * Math.min(16, rect.width * .018)}px`)
      window.style.setProperty('--depth-y', `${-y * Math.min(12, rect.height * .018)}px`)
    }
    host.addEventListener('pointermove', move)
    host.addEventListener('pointerleave', reset)
    host.addEventListener('pointercancel', reset)
    motion.addEventListener('change', reset)
    return () => {
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', reset)
      host.removeEventListener('pointercancel', reset)
      motion.removeEventListener('change', reset)
    }
  }, [])
  return <span ref={ref} className={contain ? 'depth-window depth-window--contain' : 'depth-window'}>
    <img src={src} alt={alt} loading="lazy" draggable={false} />
  </span>
}
