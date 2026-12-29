import { useEffect, useRef, useState } from 'react'
import ThemeSwitch from './ThemeSwitch'

export default function PhoneNav({ items, selection, navigate, theme, setTheme }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef(null)
  const shell = useRef(null)
  useEffect(() => {
    if (!open) return
    function outside(e) {
      if (!shell.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])
  function close() {
    setOpen(false)
    trigger.current.focus({preventScroll:true})
  }
  return <nav className="nav-shell phone-nav" aria-label="Primary navigation" ref={shell}
    onKeyDown={e => { if (open && e.key === 'Escape') close() }}>
    <a className="brand" href="#about" aria-label="Giovanni Peila, back to top" onClick={e=>{e.preventDefault();setOpen(false);navigate('about')}}>Giovanni Peila</a>
    <button ref={trigger} className="phone-trigger" aria-label="Navigation menu" aria-expanded={open}
      aria-controls="phone-links" onClick={() => setOpen(!open)}>
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7">
        <path d={open ? 'M5 5L19 19M19 5L5 19' : 'M3 6H21M3 12H21M3 18H21'}/>
      </svg>
    </button>
    <div id="phone-links" data-open={open} inert={!open} aria-hidden={!open}>
      {items.map(([id,label]) => <a key={id} href={'#'+id} aria-current={selection===id?'location':undefined}
        onClick={e => { e.preventDefault(); close(); navigate(id) }}>{label}</a>)}
      <ThemeSwitch theme={theme} onChange={setTheme} compact />
    </div>
  </nav>
}
