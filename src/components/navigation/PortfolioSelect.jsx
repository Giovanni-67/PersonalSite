import { Select, SelectContent, SelectItem, SelectLabel, SelectList, SelectTrigger, SelectValue } from '@ui-sdk/react/select'

// Preserve the SDK's focus, positioning and keyboard behavior on an opaque paper surface.
export default function PortfolioSelect({ label, options, value, onValueChange, placeholder, className, popupClassName = "" }) {
  return (
    <Select value={value} onValueChange={onValueChange} placeholder={placeholder}>
      <div className={className}>
        <SelectLabel>{label}</SelectLabel>
        <SelectTrigger className="portfolio-trigger">
          <SelectValue />
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2"/>
          </svg>
        </SelectTrigger>
      </div>
      <SelectContent sideOffset={8} className={`portfolio-options ${popupClassName}`.trim()}>
        <SelectList>
          {options.map(option => (
            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
          ))}
        </SelectList>
      </SelectContent>
    </Select>
  )
}
