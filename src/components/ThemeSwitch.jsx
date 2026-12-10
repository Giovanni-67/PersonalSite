import { useEffect, useState } from 'react'
import { GlassButton } from './liquid-glass/glass-button'

export default function ThemeSwitch() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  const next = theme === 'dark' ? 'light' : 'dark'
  const changeTheme = () => {
    try { localStorage.setItem('portfolio-theme-choice', next) } catch { /* Theme selection still works without storage. */ }
    setTheme(next)
  }
  return <GlassButton pull={false} className="theme-switch glass-control" type="button" aria-label={`Change theme to ${next}`} title={`Theme: ${theme}. Switch to ${next}`} onClick={changeTheme}><span className="theme-mobile-label">{theme === 'dark' ? 'Light' : 'Dark'}</span><span className="theme-swatch" aria-hidden="true" /><span className="theme-name">Chrome {theme}</span></GlassButton>
}
