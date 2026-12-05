import ContourBackground from './ContourBackground'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { lazy, Suspense } from 'react'
const ProjectCrumple = lazy(() => import('./ProjectCrumple'))
import ProjectCylinder from './ProjectCylinder.jsx'
import ProjectArchitecture from './ProjectArchitecture'
import { startProjectZoom } from './projectZoom'
export default function ProjectRail({ projects }) {
  const [active, setActive] = useState(0)
  const controller = useRef(null)
  const [selected, setSelected] = useState(null)
  const [snapshot, setSnapshot] = useState(null)
  const openingRef = useRef(Promise.resolve())
  const zoomRef = useRef(null)
  const dialogRef = useRef(null), originRef = useRef(null), closingRef = useRef(false)

  const enter = async (project, origin, frame) => {
    if (zoomRef.current || dialogRef.current?.open) return
    originRef.current = origin
    const zoom = startProjectZoom(frame)
    if (zoom) {
      zoomRef.current = zoom
      try { await zoom.finished } catch { return }
      if (zoomRef.current !== zoom) return
    }
    history.pushState(null, '', `#project/${project.variant}`)
    setSelected(project)
  }

  useEffect(() => {
    const sync = () => {
      const zoom = zoomRef.current
      if (zoom && !dialogRef.current?.open) {
        zoom.dispose()
        document.body.style.overflow = zoom.previousOverflow
        zoomRef.current = null
      }
      const slug = location.hash.startsWith('#project/') ? location.hash.slice(9) : null
      const project = projects.find(item => item.variant === slug)
      setSelected(project || null)
      if (!project) originRef.current?.focus({ preventScroll: true })
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      const zoom = zoomRef.current
      if (zoom && !dialogRef.current?.open) {
        zoom.dispose()
        document.body.style.overflow = zoom.previousOverflow
        zoomRef.current = null
      }
    }
  }, [projects])

  useLayoutEffect(() => {
    if (!selected) return undefined
    const dialog = dialogRef.current
    const zoom = zoomRef.current
    const overflow = zoom?.previousOverflow ?? document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    openingRef.current = zoom
      ? zoom.settle(dialog).catch(() => {}).then(() => {
        zoom.dispose()
        if (zoomRef.current === zoom) zoomRef.current = null
      })
      : Promise.resolve()
    return () => {
      zoom?.dispose()
      if (zoomRef.current === zoom) zoomRef.current = null
      dialog.close()
      document.body.style.overflow = overflow
      closingRef.current = false
      setSnapshot(null)
    }
  }, [selected])
  const finishClose = () => {
    dialogRef.current?.close(); originRef.current?.focus({ preventScroll: true }); history.replaceState(null, '', '#work'); setSelected(null); setSnapshot(null); closingRef.current = false
  }
  const close = async () => {
    if (closingRef.current) return
    closingRef.current = true
    await openingRef.current
    const dialog = dialogRef.current
    if (!dialog?.open) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { finishClose(); return }
    try {
      const width = dialog.clientWidth, height = dialog.clientHeight
      const { toPng } = await import('html-to-image')
      const src = await toPng(dialog, { width, height, pixelRatio: Math.min(devicePixelRatio, 1.5), backgroundColor: getComputedStyle(dialog).backgroundColor, cacheBust: false, skipFonts: true })
      if (dialog.open) setSnapshot({ src, width, height, paperColor: getComputedStyle(dialog).backgroundColor })
    } catch { finishClose() }
  }
  return <>
    <ProjectCylinder {...{projects, controller, active, setActive}} onOpen={enter} />
    {selected && <dialog ref={dialogRef} className="project-dialog" aria-labelledby="detail-title" onCancel={event => { event.preventDefault(); close() }} onClick={event => { if (event.target === dialogRef.current) close() }}>
      <ContourBackground detail />
      {snapshot && <Suspense fallback={null}><ProjectCrumple snapshot={snapshot} onReady={() => { dialogRef.current.dataset.crumpling = 'true' }} onDone={finishClose} /></Suspense>}
      <button className="detail-close" onClick={close} autoFocus>Back to projects</button>
      <ProjectArchitecture key={selected.variant} project={selected} />
    </dialog>}
  </>
}
