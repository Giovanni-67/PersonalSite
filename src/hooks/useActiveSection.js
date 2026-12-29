import { useEffect, useState, useRef } from 'react'

export function useActiveSection(sectionIds) {
  const travel = useRef(null)
  const [active, setActive] = useState('')

  useEffect(() => {
    const sections = ['top', ...sectionIds].map(id => document.getElementById(id)).filter(Boolean)
    let destination = null
    let frame = 0
    const select = section => setActive(section && section.id !== 'top' ? section.id : '')
    const update = () => {
      frame = 0
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      if (animation) return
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
    let animation = 0, galleryCheck = 0
    travel.current = id => {
      clearTimeout(galleryCheck)
      cancelAnimationFrame(animation)
      const target = sections.find(section => section.id === id)
      if (!target) return
      destination = target
      select(target)
      const from = scrollY
      const end = () => Math.min(document.documentElement.scrollHeight - innerHeight,
        scrollY + target.getBoundingClientRect().top - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0))
      const start = performance.now()
      const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 :
        Math.min(980, 440 + Math.sqrt(Math.abs(end()-from))*7)
      const step = now => {
        const t = duration ? Math.max(0, Math.min(1,(now-start)/duration)) : 1
        // Follow reflow during travel. Release scroll ownership on the last frame.
        const eased = t*t*t*(10+t*(6*t-15))
        window.scrollTo({top: from + (end()-from)*eased, behavior:'instant'})
        if (t < 1) animation = requestAnimationFrame(step)
        else { animation = 0; destination = null; schedule() }
      }
      step(start)
    }
    const cancel = () => {
      clearTimeout(galleryCheck)
      cancelAnimationFrame(animation)
      animation = 0
      // Stop the native smooth scroll before handing control back to user input.
      if (destination && Math.abs(destination.getBoundingClientRect().top) > 2) window.scrollTo({ top: window.scrollY, behavior: 'instant' })
      destination = null
      schedule()
    }
    const onWheel = event => {
      clearTimeout(galleryCheck)
      cancelAnimationFrame(animation)
      animation = 0
      if (destination && event.cancelable && !event.ctrlKey && event.deltaY && Math.abs(destination.getBoundingClientRect().top)>2) {
        // Chromium can consume the first wheel delta while aborting an anchor animation.
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
        destination = null
        event.preventDefault()
        window.scrollBy({ top: event.deltaY * unit, behavior: 'instant' })
        schedule()
      } else cancel()
    }
    let touchOrigin = null
    const onTouchStart = event => {
      const touch = event.touches[0]
      touchOrigin = event.touches.length === 1 ? [touch.clientX, touch.clientY] : null
    }
    const onTouchMove = event => {
      if (!touchOrigin || event.touches.length !== 1) return
      const touch = event.touches[0]
      const dx = Math.abs(touch.clientX - touchOrigin[0])
      const dy = Math.abs(touch.clientY - touchOrigin[1])
      if (dy >= 8 && dy > dx) {
        touchOrigin = null
        cancel()
      }
    }
    const resetTouch = () => { touchOrigin = null }
    // Focus can scroll a gallery button into view before the poster arrives.
    // Check once after the click and any active journey have both settled.
    const alignGallery = event => {
      if (!event.target.closest?.('#work .work-tools') || location.hash !== '#work') return
      clearTimeout(galleryCheck)
      const check = () => {
        if (location.hash !== '#work') return
        if (animation) { galleryCheck = setTimeout(check, 50); return }
        const top = document.getElementById('work')?.getBoundingClientRect().top
        if (top > 2) travel.current('work')
      }
      galleryCheck = setTimeout(check, 100)
    }
    const onPointerDown = event => {
      // Clicking a control during the journey is not a scroll gesture.
      if (event.pointerType === 'mouse' &&
          (event.button === 1 || event.clientX >= document.documentElement.clientWidth)) cancel()
    }
    const onKeyDown = event => {
      if (event.defaultPrevented) return
      const control = event.target.closest?.('button, input, select, textarea, [contenteditable], [role="radio"], [role="combobox"], [role="option"], [role="listbox"]')
      if (control && ['ArrowUp', 'ArrowDown', 'Home', 'End', ' '].includes(event.key)) return
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Escape', 'Tab'].includes(event.key)) cancel()
    }
    // Record the selected link before the browser starts scrolling.
    document.addEventListener('click', navigate, true)
    document.addEventListener('click', alignGallery, true)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', cancel)
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: true })
    window.addEventListener('touchend', resetTouch, { passive: true })
    window.addEventListener('touchcancel', resetTouch, { passive: true })
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('popstate', cancel)
    update()
    return () => {
      clearTimeout(galleryCheck)
      cancelAnimationFrame(animation)
      window.removeEventListener('popstate', cancel)
      handoff.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('click', navigate, true)
      document.removeEventListener('click', alignGallery, true)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', cancel)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', resetTouch)
      window.removeEventListener('touchcancel', resetTouch)
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [sectionIds])

  return [active, id => travel.current?.(id)]
}
