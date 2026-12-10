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
  return <GlassButton tint={0} pull={false} className="theme-switch glass-theme-control" type="button" aria-label={`Change theme to ${next}`} title={`Switch to ${next} mode`} onClick={changeTheme}>{theme === 'dark' ? 'Light' : 'Dark'}</GlassButton>
}
