import { createPortal } from 'react-dom'
import { createRoot } from 'react-dom/client'
import ContourBackground from '../../src/components/effects/ContourBackground'

export function mount(detail) {
  const host = document.createElement('div')
  const surface = document.querySelector(detail ? 'dialog' : 'main')
  createRoot(host).render(createPortal(<ContourBackground detail={detail} />, surface))
}
