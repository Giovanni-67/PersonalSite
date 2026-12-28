import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control'

// The native SDK owns focus and selection; the selected radio paints a matte surface.
export default function NavigationTabs({value,onValueChange,options}) {
  return <SegmentedControl aria-label="Page sections" value={value} onValueChange={next=>next&&onValueChange(next)} className="nav-tabs">
    {options.map(option=><SegmentedControlItem key={option.value} value={option.value}
      onClick={value === option.value ? () => onValueChange(option.value) : undefined}
      className="nav-tab">
      <span className="tab-label">{option.label}</span>
    </SegmentedControlItem>)}
  </SegmentedControl>
}
