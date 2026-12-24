# Liquid Glass UI

Upstream: https://github.com/bilalgursen/liquid-glass
Documentation: https://liquidglass.onemorethink.dev/docs
License: MIT; see LICENSE.

The nine TypeScript files are copied verbatim from the button, card, tabs and select registries on 2026-12-09. `upstream.json` records SHA-256 hashes and registry URLs. Update from those sources rather than editing the renderer or shaders.

Desktop navigation composes the upstream GlassLens and UI SDK segmented control with a live GlassCard in its resting highlight; this keeps refraction visible after the traveling animation ends. Phones and tablets below 1200px use GlassSelect with its documented quick tempo and six section destinations. A low-tint live GlassCard draws the header and follows the moving background. The project picker also uses GlassSelect. GlassButton draws the plain Light/Dark toggle and carousel arrows with zero tint, as in the button demo. The site supplies layout and its Chrome palette through `src/styles/glass-integration.css` and the documented `--glass-tint` variable.

Tailwind v4 supplies the upstream utilities without resetting the portfolio. Only the native popover border/background is reset around Select. Pinned UI SDK packages provide keyboard, focus, selection and popup behavior. Section navigation records history and scrolls without transferring keyboard focus away from the desktop tabs.

The header and button tint explicitly follows the Chrome palette. Old inverse-colour hover rules must not override arrow colours. Tests in `liquid-glass-controls.spec.js` cover repeated theme painting, desktop dragging, keyboard navigation, the WebGL fallback, mobile/tablet dropdowns, arrow visibility and narrow layouts. Existing swipe and cinematic loading checks remain in `mobile-refinements.spec.js`.

The contour and project canvases preserve their finished WebGL drawing buffers so asynchronous DOM snapshots see actual rendered pixels, rather than intermittently cleared black frames. This trades buffer retention for stable refraction without changing the glass engine. A painted-pixel regression covers the light backdrop.

Actual iPhone Safari hardware performance remains unverified. The photo tunnel is not part of this integration.
