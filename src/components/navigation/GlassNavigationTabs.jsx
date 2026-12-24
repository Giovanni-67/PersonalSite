import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control'
import { GlassLens } from '../liquid-glass/glass-lens'
import { GlassCard } from '../liquid-glass/glass-card'

// Keep the upstream traveling lens, with real glass in its resting highlight too.
export default function GlassNavigationTabs({value,onValueChange,options}) {
  return <SegmentedControl aria-label="Page sections" value={value} onValueChange={next=>next&&onValueChange(next)} className="persistent-glass-tabs relative isolate inline-flex" data-glass-host="">
    <GlassLens value={value}/>
    {options.map(option=><SegmentedControlItem key={option.value} value={option.value}
      // A selected radio emits no change, but clicking it should still return to the heading.
      onClick={value === option.value ? () => onValueChange(option.value) : undefined}
      className="persistent-glass-tab relative inline-flex">
      {value===option.value&&<span data-glass-highlight="" aria-hidden="true" className="persistent-glass-highlight">
        <GlassCard material="tinted" blur={.5} className="resting-tab-glass rounded-full"/>
      </span>}
      <span className="tab-label">{option.label}</span>
    </SegmentedControlItem>)}
  </SegmentedControl>
}
