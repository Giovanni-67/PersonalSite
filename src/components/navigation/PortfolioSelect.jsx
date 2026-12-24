import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Select, SelectContent, SelectItem, SelectLabel, SelectList, SelectTrigger, SelectValue } from '@ui-sdk/react/select'
import { GlassLayer } from '../liquid-glass/glass-layer'

function subscribe(update) {
  const observer = new MutationObserver(update)
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

// Keep the SDK's focus, positioning and keyboard behavior. The options sit on
// a single CSS surface instead of taking snapshots of the page on each frame.
export default function PortfolioSelect({ label, options, value, onValueChange, placeholder, className }) {
  const theme = useSyncExternalStore(subscribe, () => document.documentElement.dataset.theme)
  const wrapper = useRef(null)
  // The upstream layer clears its host tone on effect cleanup, including StrictMode replay.
  useEffect(() => {
    const trigger = wrapper.current?.querySelector('[role="combobox"]')
    if (trigger) trigger.dataset.glassTone = theme
  }, [theme])
  return (
    <Select value={value} onValueChange={onValueChange} placeholder={placeholder}>
      <div ref={wrapper} className={className}>
        <SelectLabel>{label}</SelectLabel>
        <SelectTrigger data-glass-host="" className="portfolio-trigger">
          <GlassLayer material="tinted" pull={false} />
          <SelectValue />
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2"/>
          </svg>
        </SelectTrigger>
      </div>
      <SelectContent data-glass-popup="" data-glass-tone={theme} sideOffset={8} className="portfolio-options">
        <SelectList>
          {options.map(option => (
            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
          ))}
        </SelectList>
      </SelectContent>
    </Select>
  )
}
