import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ProjectCylinder from './ProjectCylinder.jsx'
import ProjectArchitecture from './ProjectArchitecture'
import { startProjectZoom } from './projectZoom'

const loadFold = () => import('./ProjectCrumple')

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
    const zoom = matchMedia('(max-width: 720px)').matches ? null : startProjectZoom(frame)
    if (zoom) {
      loadFold().catch(() => {})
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
      controller.current?.hide?.(-1)
      delete dialog.dataset.crumpling
      dialog.close()
      document.body.style.overflow = overflow
      closingRef.current = false
      setSnapshot(null)
    }
  }, [selected])
  const finishClose = () => {
    dialogRef.current?.close()
    originRef.current?.focus({ preventScroll: true })
    history.replaceState(null, '', '#work')
    setSelected(null)
    setSnapshot(null)
    closingRef.current = false
  }
  // Losing the graphics context or stalling a shader must not block navigation.
  useEffect(() => {
    if (!snapshot) return
    const timeout = setTimeout(finishClose, 1000)
    return () => clearTimeout(timeout)
  }, [snapshot])

  const close = async () => {
    if (closingRef.current) return
    closingRef.current = true
    const dialog = dialogRef.current
    await openingRef.current
    if (!dialog?.open || dialog !== dialogRef.current || !closingRef.current) return
    if (matchMedia('(max-width: 720px), (prefers-reduced-motion: reduce)').matches) { finishClose(); return }
    try {
      // A slow connection or missing chunk must never trap a visitor in the dialog.
      const loaded = await Promise.race([
        loadFold(),
        new Promise(resolve => setTimeout(resolve, 160)),
      ])
      if (!dialog.open || dialog !== dialogRef.current) return
      if (!loaded) return finishClose()
      const poster = controller.current?.posterFor?.(projects.indexOf(selected))
      if (!poster || poster.top >= innerHeight || poster.top + poster.height <= 0) return finishClose()
      setSnapshot({ ...poster, Component: loaded.default })
    } catch { finishClose() }
  }
  return <>
    <ProjectCylinder {...{projects, controller, active, setActive}} onOpen={enter} />
    {selected && <dialog ref={dialogRef} className="project-dialog" aria-labelledby="detail-title" onKeyDown={event => {
        // Browsers can force-close the dialog on a second native cancel.
        if (event.key === 'Escape' && !event.defaultPrevented) {
          event.preventDefault()
          close()
        }
      }}
      onCancel={event => { event.preventDefault(); close() }}
      onClose={event => { if (!event.currentTarget.open && event.currentTarget === dialogRef.current && location.hash.startsWith('#project/')) finishClose() }}
      onClick={event => { if (event.target === dialogRef.current) close() }}>
      {snapshot && <snapshot.Component snapshot={snapshot} onReady={() => {
        controller.current?.hide?.(snapshot.index)
        dialogRef.current.dataset.crumpling = 'true'
      }} onDone={finishClose} />}
      <ProjectArchitecture key={selected.variant} project={selected} onClose={close} />
    </dialog>}
  </>
}
