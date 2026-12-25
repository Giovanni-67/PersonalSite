# Project details

## Sub-features
Selection and return in src/components/projects/ProjectRail.jsx.

## How to get to it (user POV)
Open /#work, choose each project, open Click To See More, scroll to the final detail and return via Back To Projects.

## Driving it with Playwright
tests/browser/projects.spec.js checks each fixture title, last item visibility, dialog closure and horizontal overflow. Save work screenshots.

## Gotchas
Check mobile, short desktop and reduced motion separately.
