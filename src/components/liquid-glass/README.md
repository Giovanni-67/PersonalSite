# Liquid Glass UI

Upstream: https://github.com/bilalgursen/liquid-glass
Documentation: https://liquidglass.onemorethink.dev/docs
License: MIT; see LICENSE.

The five TypeScript component and rendering files are copied verbatim from the button and card registries on 2026-12-09. `upstream.json` records their SHA-256 hashes and registry URLs. Update from those sources rather than editing the renderer or shaders.

The portfolio uses GlassCard for the navigation shell and GlassButton for navigation links, the theme/menu controls, and project/Experience arrows. Styling is in `src/glass-integration.css`. Tailwind v4 supplies only the upstream utilities, without Preflight; the existing site CSS remains responsible for layout and typography. UI SDK is pinned to the upstream registry version.

The page fades its theme background. Navbar requests the documented `glass-measure` event after that transition so idle glass samples the completed theme. Native links, accessible names, keyboard controls, disabled arrows and the CSS fallback are exercised in `tests/browser/liquid-glass-controls.spec.js`. The mobile swipe/loader regressions remain in `mobile-refinements.spec.js`.

A local Chromium check found one shared glass WebGL2 context and zero glass draw calls over one second after settling on About. This is a laboratory check, not an iPhone performance measurement. The production JS gzip size grew from approximately 132 kB to 180 kB for the main bundle; CSS gzip grew from 16 kB to 19 kB.
