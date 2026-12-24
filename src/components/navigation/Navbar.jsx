import PhoneNav from './PhoneNav'
import usePhone from '../../hooks/usePhone'
import { GlassCard } from '../liquid-glass/glass-card'
import GlassNavigationTabs from './GlassNavigationTabs'
import PortfolioSelect from './PortfolioSelect'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useActiveSection } from '../../hooks/useActiveSection'
import ThemeSwitch from './ThemeSwitch'

const navItems = [['about', 'About'], ['work', 'Work'], ['experience', 'Experience'], ['education', 'Education'], ['skills', 'Skills'], ['contact', 'Contact']]
const sectionIds = navItems.map(([id]) => id)

export default function Navbar() {
  const phone = usePhone()
  const activeSection = useActiveSection(sectionIds)
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme)
  const [revealed, setRevealed] = useState(false)
  const [desktop, setDesktop] = useState(() => matchMedia('(min-width: 1200px)').matches)
  const [selection, setSelection] = useState(activeSection || 'about')
  const [isScrolled, setIsScrolled] = useState(false)
  const [occluded, setOccluded] = useState(false)
  const headerRef = useRef(null)
  useEffect(() => {
    // Apply the palette after the newly mounted glass layer resets its host.
    const frame = requestAnimationFrame(() => {
      const shell = headerRef.current?.querySelector('.nav-shell--glass')
      if (shell) shell.dataset.glassTone = theme
    })
    return () => cancelAnimationFrame(frame)
  }, [theme, phone, revealed, occluded])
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

  useEffect(() => {
    const update = () => setOccluded(Boolean(document.querySelector('.project-dialog[open]')))
    const observer = new MutationObserver(update)
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']})
    update()
    return () => observer.disconnect()
  }, [])

  return <header inert={!revealed || occluded} aria-hidden={!revealed || occluded} data-revealed={revealed} ref={headerRef} className={`site-header${isScrolled ? ' site-header--scrolled' : ''}`}>
    {revealed && !occluded && (phone ? <PhoneNav items={navItems} {...{selection,navigate,theme,setTheme}} /> : <GlassCard material="tinted" blur={5} optics={{bendMode:'bezel',rimShine:.5}} className="nav-shell nav-shell--glass rounded-full">
      <a className="brand" href="#about" aria-label="Giovanni Peila, back to top">Giovanni Peila</a>
      <ThemeSwitch theme={theme} onChange={setTheme} />
      <nav className={desktop ? 'glass-desktop-navigation' : 'glass-compact-navigation'} aria-label="Primary navigation">
        {desktop ? <GlassNavigationTabs key={theme} value={selection} onValueChange={navigate}
          options={navItems.map(([value,label]) => ({value,label}))} />
          : <PortfolioSelect label={<span className="sr-only">Navigate to section</span>} placeholder="Menu"
              value={selection} onValueChange={navigate} className="compact-navigation"
              options={navItems.map(([value,label]) => ({value,label}))} />}
      </nav>
    </GlassCard>)}
  </header>
}
