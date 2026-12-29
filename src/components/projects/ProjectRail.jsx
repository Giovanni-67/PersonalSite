import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ProjectCylinder from './ProjectCylinder.jsx'
import ProjectArchitecture from './ProjectArchitecture'
import { startProjectZoom } from './projectZoom'

export default function ProjectRail({ projects }) {
  const [active, setActive] = useState(0)
  const controller = useRef(null)
  const [selected, setSelected] = useState(null)
  const zoomRef = useRef(null)
  const dialogRef = useRef(null), originRef = useRef(null)

  const enter = async (project, origin, frame) => {
    if (zoomRef.current || dialogRef.current?.open) return
    originRef.current = origin
    const zoom = matchMedia('(max-width: 720px)').matches ? null : startProjectZoom(frame)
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
      if (project) {
        controller.current?.choose(projects.indexOf(project), true)
        originRef.current = document.activeElement?.closest('.skill-proof a') || null
      }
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
    zoom?.settle(dialog).catch(() => {}).finally(() => {
      zoom.dispose()
      if (zoomRef.current === zoom) zoomRef.current = null
    })
    return () => {
      zoom?.dispose()
      if (zoomRef.current === zoom) zoomRef.current = null
      dialog.close()
      document.body.style.overflow = overflow
    }
  }, [selected])
  const close = () => {
    dialogRef.current?.close()
    originRef.current?.focus({ preventScroll: true })
    history.replaceState(null, '', '#work')
    const action = document.querySelector('.work-wall a')?.getBoundingClientRect()
    const fromSkills = originRef.current?.closest('.skill-proof')
    if (!originRef.current || fromSkills || !action || action.bottom > innerHeight || action.top < 0) {
      document.getElementById('work')?.scrollIntoView({behavior:'instant'})
      document.querySelector('.work-wall a')?.focus({preventScroll:true})
    }
    setSelected(null)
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
      onClose={event => { if (!event.currentTarget.open && event.currentTarget === dialogRef.current && location.hash.startsWith('#project/')) close() }}
      onClick={event => { if (event.target === dialogRef.current) close() }}>
      <ProjectArchitecture key={selected.variant} project={selected} onClose={close} />
    </dialog>}
  </>
}
