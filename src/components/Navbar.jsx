import { AnimatePresence, motion } from 'motion/react'
import NavGlass from './NavGlass'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useActiveSection } from '../hooks/useActiveSection'
import ThemeSwitch from './ThemeSwitch'

const navItems = [['about', 'About'], ['work', 'Work'], ['experience', 'Experience'], ['education', 'Education'], ['skills', 'Skills'], ['contact', 'Contact']]
const sectionIds = navItems.map(([id]) => id)

export default function Navbar() {
  const activeSection = useActiveSection(sectionIds)
  const [revealed, setRevealed] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const [tone, setTone] = useState('dark')
  const [useLiquidNav, setUseLiquidNav] = useState(false)
  const [hoveredId, setHoveredId] = useState(null)
  const headerRef = useRef(null)
  const navRef = useRef(null)
  const indicatorRef = useRef(null)
  const highlightedId = hoveredId ?? activeSection

  useLayoutEffect(() => {
    const nav = navRef.current
    const indicator = indicatorRef.current
    if (!nav || !indicator) return undefined
    let cancelled = false
    const measure = () => {
      const link = nav.querySelector(`a[href="#${highlightedId}"]`)
      if (!link) {
        indicator.style.opacity = '0'
        return
      }
      const parent = nav.getBoundingClientRect()
      const bounds = link.getBoundingClientRect()
      indicator.style.width = `${bounds.width}px`
      indicator.style.height = `${bounds.height}px`
      indicator.style.transform = `translate(${bounds.left - parent.left}px, ${bounds.top - parent.top}px)`
      indicator.style.opacity = '1'
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(nav)
    document.fonts.ready.then(() => { if (!cancelled) measure() })
    return () => { cancelled = true; observer.disconnect() }
  }, [highlightedId, useLiquidNav, isOpen])

  useLayoutEffect(() => {
    const sections = ['top', ...sectionIds].map(id => document.getElementById(id)).filter(Boolean)
    let frame = 0
    const update = () => {
      frame = 0
      setIsScrolled(window.scrollY > 24)
      const about = sections.find(section => section.id === 'about')
      const arrived = about && about.getBoundingClientRect().top <= innerHeight * .15
      setRevealed(Boolean(arrived && !document.documentElement.hasAttribute('data-cinematic-handoff')))
      const shell = headerRef.current.querySelector('.nav-shell').getBoundingClientRect()
      const line = shell.top + shell.height / 2
      const section = sections.find(element => {
        const bounds = element.getBoundingClientRect()
        return bounds.top <= line && bounds.bottom > line
      })
      // Follow the surface behind the header, independently of the clicked destination.
      setTone(section ? (['top', 'contact'].includes(section.id) ? 'dark' : 'light') : (window.scrollY < 2 || line > sections.at(-1).getBoundingClientRect().bottom ? 'dark' : 'light'))
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    const handoff = new MutationObserver(schedule)
    handoff.observe(document.documentElement, {attributes:true, attributeFilter:['data-cinematic-handoff']})
    const layout = new ResizeObserver(schedule)
    sections.forEach(section => layout.observe(section))
    window.addEventListener('pageshow', schedule)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      handoff.disconnect()
      layout.disconnect()
      window.removeEventListener('pageshow', schedule)
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  useEffect(() => {
    const query = window.matchMedia('(min-width: 900px)')
    const update = () => { setUseLiquidNav(query.matches); if (query.matches) setIsOpen(false) }
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => { if (!revealed) setIsOpen(false) }, [revealed])

  return <header inert={!revealed} aria-hidden={!revealed} data-revealed={revealed} onKeyDown={event => {
    if (event.key === 'Escape' && isOpen) {
      setIsOpen(false)
      headerRef.current.querySelector('.menu-button').focus()
    }
  }} ref={headerRef} data-tone={tone} className={`site-header${isScrolled ? ' site-header--scrolled' : ''}`}>
    <div className="nav-shell nav-shell--fallback">
      <NavGlass />
      <a className="brand" href="#top" aria-label="Giovanni Peila, back to top">Giovanni Peila</a>
      <ThemeSwitch />
      <button className="menu-button" type="button" aria-expanded={isOpen} aria-controls="primary-navigation" onClick={() => setIsOpen(open => !open)}><span className="sr-only">{isOpen ? 'Close' : 'Open'} navigation</span><span aria-hidden="true" /><span aria-hidden="true" /></button>
      <nav ref={navRef} id="primary-navigation" className={isOpen ? 'nav--open' : ''} aria-label="Primary navigation" onMouseLeave={() => setHoveredId(null)}>
        {useLiquidNav && <span ref={indicatorRef} className="nav-liquid-indicator" aria-hidden="true"></span>}
        <ul>{navItems.map(([id, label]) => {
          const isHighlighted = highlightedId === id
          return <li key={id} className={isHighlighted ? 'nav-item nav-item--highlighted' : 'nav-item'}>
            <a className={activeSection === id ? 'is-active' : ''} aria-current={activeSection === id ? 'location' : undefined} href={`#${id}`} onMouseEnter={() => setHoveredId(id)} onFocus={() => setHoveredId(id)} onBlur={() => setHoveredId(null)} onClick={() => setIsOpen(false)}>{label}</a>
          </li>
        })}</ul>
      </nav>
    </div>
    <AnimatePresence>{isOpen && <motion.div className="mobile-nav-backdrop" aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsOpen(false)} />}</AnimatePresence>
  </header>
}
