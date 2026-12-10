import { GlassCard } from './liquid-glass/glass-card'
import GlassNavigationTabs from './GlassNavigationTabs'
import { GlassSelect } from './liquid-glass/glass-select'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useActiveSection } from '../hooks/useActiveSection'
import ThemeSwitch from './ThemeSwitch'

const navItems = [['about', 'About'], ['work', 'Work'], ['experience', 'Experience'], ['education', 'Education'], ['skills', 'Skills'], ['contact', 'Contact']]
const sectionIds = navItems.map(([id]) => id)

export default function Navbar() {
  const activeSection = useActiveSection(sectionIds)
  const [revealed, setRevealed] = useState(false)
  const [desktop, setDesktop] = useState(() => matchMedia('(min-width: 1200px)').matches)
  const [selection, setSelection] = useState(activeSection || 'about')
  const [isScrolled, setIsScrolled] = useState(false)
  const [tone, setTone] = useState('dark')
  const headerRef = useRef(null)
  const navigate = id => {
    if (!sectionIds.includes(id)) return
    setSelection(id)
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`)
    document.getElementById(id)?.scrollIntoView({behavior:'instant',block:'start'})
  }
  useEffect(() => { if (activeSection) setSelection(activeSection) }, [activeSection])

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
    const query = matchMedia('(min-width: 1200px)')
    const update = () => setDesktop(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return <header inert={!revealed} aria-hidden={!revealed} data-revealed={revealed} ref={headerRef} data-tone={tone} className={`site-header${isScrolled ? ' site-header--scrolled' : ''}`}>
    <GlassCard live tint={.12} blur={1} optics={{bendMode:'bezel',rimShine:.5}} className="nav-shell nav-shell--glass rounded-full">
      <a className="brand" href="#top" aria-label="Giovanni Peila, back to top">Giovanni Peila</a>
      <ThemeSwitch />
      <nav className={desktop ? 'glass-desktop-navigation' : 'glass-compact-navigation'} aria-label="Primary navigation">
        {desktop ? <GlassNavigationTabs value={selection} onValueChange={navigate}
          options={navItems.map(([value,label]) => ({value,label}))} />
          : <GlassSelect tempo="quick" label={<span className="sr-only">Navigate to section</span>} placeholder="Menu"
              value={selection} onValueChange={navigate} className="compact-navigation"
              options={navItems.map(([value,label]) => ({value,label}))} />}
      </nav>
    </GlassCard>
  </header>
}
