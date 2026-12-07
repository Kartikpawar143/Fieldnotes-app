# Ink transition attribution

The WebGL2 ink-bleed transition in this directory is adapted from:

**ink-bleed-theme-changer** by Codemure
https://github.com/codemure-official/ink-bleed-theme-changer

Copyright (c) 2026 Codemure

Licensed under the MIT License. The original license text is preserved in
[`LICENSE`](./LICENSE).

## Fieldnotes adaptations

- Runs inside the existing single `ThemeProvider` / `useTheme` state instead of
  a standalone demo theme module.
- Uses Fieldnotes' light and dark palettes, CSS transition fallback, and
  responsive navigation.
- Adds a pixel budget for long Fieldnotes documents, SPA route invalidation,
  idle scheduling, and React lifecycle cleanup.
- Removes the demo panel, replay, slow-motion, icon-morphing, and auto-mode
  features that are not part of this application.

## Third-party dependencies

- [GSAP](https://gsap.com/) for animation timing (core library, under its own
  license).
- [html2canvas](https://html2canvas.hertzen.com/) for theme snapshots (MIT).
