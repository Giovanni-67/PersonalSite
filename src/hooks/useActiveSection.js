import { useEffect, useState } from 'react'

export function useActiveSection(sectionIds) {
  const [active, setActive] = useState('')

  useEffect(() => {
    const sections = ['top', ...sectionIds].map(id => document.getElementById(id)).filter(Boolean)
    let destination = null
    let frame = 0
    const select = section => setActive(section && section.id !== 'top' ? section.id : '')
    const update = () => {
      frame = 0
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      if (destination) {
        const remaining = destination.getBoundingClientRect().top
        if (Math.abs(remaining) > 2 && !(atBottom && remaining > 0)) return
        destination = null
      }
      // The short Contact section cannot always reach the normal activation line.
      const current = atBottom ? sections.at(-1) : sections.findLast(section => {
        const rect = section.getBoundingClientRect()
        if (section.id === 'about' && section.style.getPropertyValue('--handoff') === '0') return false
        return rect.top <= window.innerHeight * 0.35 && rect.bottom > window.innerHeight * 0.35
      })
      select(current)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    const about = sections.find(section => section.id === 'about')
    const handoff = new MutationObserver(schedule)
    if (about) handoff.observe(about, {attributes: true, attributeFilter: ['data-emerging']})
    const navigate = event => {
      const link = event.target.closest('a[href^="#"]')
      if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.hasAttribute('download') || (link.target && link.target !== '_self')) return
      const target = sections.find(section => `#${section.id}` === link.getAttribute('href'))
      if (!target) return
      destination = target
      select(target)
      schedule()
    }
    const cancel = () => {
      // Stop the native smooth scroll before handing control back to user input.
      if (destination && Math.abs(destination.getBoundingClientRect().top) > 2) window.scrollTo({ top: window.scrollY, behavior: 'instant' })
      destination = null
      schedule()
    }
    const onWheel = event => {
      if (destination && event.cancelable && !event.ctrlKey && event.deltaY && Math.abs(destination.getBoundingClientRect().top)>2) {
        // Chromium can consume the first wheel delta while aborting an anchor animation.
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
        destination = null
        event.preventDefault()
        window.scrollBy({ top: event.deltaY * unit, behavior: 'instant' })
        schedule()
      } else cancel()
    }
    const onKeyDown = event => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape'].includes(event.key)) cancel()
    }
    // Record the selected link before the browser starts scrolling.
    document.addEventListener('click', navigate, true)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', cancel)
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', cancel, { passive: true })
    window.addEventListener('pointerdown', cancel)
    window.addEventListener('keydown', onKeyDown)
    update()
    return () => {
      handoff.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('click', navigate, true)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', cancel)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', cancel)
      window.removeEventListener('pointerdown', cancel)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [sectionIds])

  return active
}
