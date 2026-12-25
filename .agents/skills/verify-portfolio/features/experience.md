# Experience artwork

## Sub-features
Selection and scene identity in src/components/experience/Experience.jsx and src/components/effects/InkLife.jsx.

## How to get to it (user POV)
Open /#experience. Focus the first tab, step right through CSAI and press Home.

## Driving it with Playwright
tests/browser/ink-scenes.spec.js uses src/data/portfolio.js and a reordered subset. Expect exactly one scene, at least 95% visible, tiger for CSAI and lotus on return to TSA.

## Gotchas
Use normal motion for visibility. Reduced motion intentionally hides .ink-life. Verify the selected panel independently.
