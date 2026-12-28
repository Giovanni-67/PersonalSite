import { useEffect, useState, useRef } from 'react'

export function useActiveSection(sectionIds) {
  const travel = useRef(null)
  const [active, setActive] = useState('')

  useEffect(() => {
    const sections = ['top', ...sectionIds].map(id => document.getElementById(id)).filter(Boolean)
    let destination = null
    let settleUntil = 0
    let frame = 0
    const select = section => setActive(section && section.id !== 'top' ? section.id : '')
    const update = () => {
      frame = 0
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      if (settleUntil && performance.now() >= settleUntil) { settleUntil = 0; destination = null }
      if (destination) {
        if (settleUntil) {
          const top = destination.getBoundingClientRect().top
          const margin = parseFloat(getComputedStyle(destination).scrollMarginTop) || 0
          const targetY = Math.min(document.documentElement.scrollHeight - innerHeight, scrollY + top - margin)
          if (performance.now() < settleUntil && Math.abs(scrollY - targetY) > 2) {
            // A browser-driven control focus/scroll may arrive after the last
            // animation frame. Preserve the explicit navigation destination.
            window.scrollTo({top:targetY,behavior:'instant'})
            return
          }
          return
        }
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
      settleUntil = 0
      destination = target
      select(target)
      schedule()
    }
    let animation = 0
    travel.current = id => {
      cancelAnimationFrame(animation)
      const target = sections.find(section => section.id === id)
      if (!target) return
      settleUntil = 0
      destination = target
      select(target)
      const from = scrollY
      const to = Math.min(document.documentElement.scrollHeight - innerHeight,
        from + target.getBoundingClientRect().top - (parseFloat(getComputedStyle(target).scrollMarginTop) || 0))
      const start = performance.now()
      const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 :
        Math.min(980, 440 + Math.sqrt(Math.abs(to-from))*7)
      const step = now => {
        const t = duration ? Math.max(0, Math.min(1,(now-start)/duration)) : 1
        window.scrollTo({top: from + (to-from)*t*t*(6-8*t+3*t*t), behavior:'instant'})
        if (t < 1) animation = requestAnimationFrame(step)
        else { animation = 0; settleUntil = now + 1200; destination = target }
      }
      step(start)
    }
    const cancel = () => {
      cancelAnimationFrame(animation)
      animation = 0
      // Stop the native smooth scroll before handing control back to user input.
      if (destination && Math.abs(destination.getBoundingClientRect().top) > 2) window.scrollTo({ top: window.scrollY, behavior: 'instant' })
      destination = null
      settleUntil = 0
      schedule()
    }
    const onWheel = event => {
      cancelAnimationFrame(animation)
      animation = 0
      if (destination && event.cancelable && !event.ctrlKey && event.deltaY && Math.abs(destination.getBoundingClientRect().top)>2) {
        // Chromium can consume the first wheel delta while aborting an anchor animation.
        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1
        destination = null
        settleUntil = 0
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
    const onSkillsAnchor = event => {
      // Only an intentional Skills layout-anchor adjustment may release the
      // already-arrived Skills settle lock. Do not interrupt active travel,
      // impose a new scroll, or alter any other section's navigation.
      if (event.target.closest?.('#skills') && destination?.id === 'skills' && settleUntil && !animation) {
        destination = null
        settleUntil = 0
        schedule()
      }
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
    document.addEventListener('portfolio:skills-anchor-adjust', onSkillsAnchor)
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
      cancelAnimationFrame(animation)
      window.removeEventListener('popstate', cancel)
      handoff.disconnect()
      cancelAnimationFrame(frame)
      document.removeEventListener('click', navigate, true)
      document.removeEventListener('portfolio:skills-anchor-adjust', onSkillsAnchor)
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
