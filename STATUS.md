# STATUS — Learn (`learn.senkrov.com`)

_Last updated: 2026-12-29_

## Goal
Deliver **Learn** (`senkrov/learn` → `https://learn.senkrov.com`, `v0.1.0`) ready for root SHA-256 commit and Cloudflare Workers Static Assets deployment with four borderless 60fps HTML5 `<canvas>` interactive lessons.

## Current Status
- Unified all DOM layouts (`HomeLabsView`, `CalibrationLabShell`, `EquationCard`, and all four `*Lesson.tsx` modules) and `<canvas>` renderers onto a single borderless `#121210` / `#FAF8F4` surface.
- Eliminated structural meta eyebrows, widget-manual prose, unused third-party math packages, and dead store/context exports.
- Verified desktop (`1440x900`) and mobile (`390x844`) canvas typography, axis-tick clearance, curve-legend placement, theme-aware contrast, and cross-stage token-sampler isolation.
- Aligned `.github/workflows/deploy.yml`, `.gitignore`, `wrangler.jsonc`, `AGENTS.md`, and file permissions (`0644`) with `senkrov/.github` fleet standards.

## Verification
- `npx tsc --noEmit`: 0 errors.
- `npm test`: 16/16 Vitest tests passing (`realityLabsMath.test.ts`, `spring.test.ts`, `progressStore.test.ts`).
- Headless Chromium `1440x900` + `390x844` Dark/Light/Print visual suite: 0 `console.error`, 0 `pageerror`, 0 `404`s, 0 external network requests, 0px mobile overflow.

## Next Step
Review unified diff, execute repository cutover and root SHA-256 commit on `master`, deploy to `https://learn.senkrov.com`, and synchronize `senkrov/.github`, `senkrov/site`, and `nsx`.
