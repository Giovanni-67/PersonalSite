import { GlassButton } from '../liquid-glass/glass-button'

export default function ThemeSwitch({ theme, onChange, compact }) {
  const next = theme === 'dark' ? 'light' : 'dark'
  const changeTheme = (event) => {
    try { localStorage.setItem('portfolio-theme-choice', next) } catch { /* Theme selection still works without storage. */ }
    const apply = () => {
      document.documentElement.dataset.theme = next
      onChange(next)
    }
    if (compact || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()
    const root = document.documentElement
    const rect = event.currentTarget.getBoundingClientRect()
    root.style.setProperty('--origin', (rect.left + rect.width/2) + 'px ' + (rect.top + rect.height/2) + 'px')
    document.startViewTransition(apply)
  }
  if (compact) return <button className="phone-theme" onClick={changeTheme}>Switch to {next} mode</button>
  return <GlassButton material="tinted" pull={false} className="theme-switch glass-theme-control" type="button" aria-label={`Change theme to ${next}`} title={`Switch to ${next} mode`} onClick={changeTheme}>{theme === 'dark' ? 'Light' : 'Dark'}</GlassButton>
}
