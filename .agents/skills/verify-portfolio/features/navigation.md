# Section selection

## Sub-features
Active section in src/components/navigation/Navbar.jsx.

## How to get to it (user POV)
From /#about choose Work, then navigate through Contact and back.

## Driving it with Playwright
tests/browser/selection.spec.js samples the selected radio across frames. The clicked label must stay selected through each transition.

## Gotchas
A final screenshot alone misses selection flicker.
