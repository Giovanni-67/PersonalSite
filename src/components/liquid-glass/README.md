# Liquid Glass UI

Upstream: https://github.com/bilalgursen/liquid-glass
Documentation: https://liquidglass.onemorethink.dev/docs
License: MIT; see LICENSE.

The nine TypeScript files are copied verbatim from the button, card, tabs and select registries on 2026-12-09. `upstream.json` records SHA-256 hashes and registry URLs. Update from those sources rather than editing the renderer or shaders.

Desktop navigation keeps the traveling GlassLens. Resting controls use tinted local surfaces to avoid capturing the page during scroll. PortfolioSelect combines a tinted trigger with the UI SDK select and a CSS popup. Phones use the mobile menu.

Tailwind v4 supplies the upstream utilities without resetting the portfolio. Only the native popover border/background is reset around Select. Pinned UI SDK packages provide keyboard, focus, selection and popup behavior. Section navigation records history and scrolls without transferring keyboard focus away from the desktop tabs.

The header and button tint explicitly follows the Chrome palette. Old inverse-colour hover rules must not override arrow colours. Tests in `liquid-glass-controls.spec.js` cover repeated theme painting, desktop dragging, keyboard navigation, the WebGL fallback, mobile/tablet dropdowns, arrow visibility and narrow layouts. Existing swipe and cinematic loading checks remain in `mobile-refinements.spec.js`.

The contour and project canvases retain drawing buffers for snapshots.

Actual iPhone Safari hardware performance remains unverified. The photo tunnel is not part of this integration.
