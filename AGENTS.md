> **Global Standards:** Inherits account-wide rules from https://raw.githubusercontent.com/senkrov/.github/master/AGENTS.md

# AGENTS.md — Learn (`learn.senkrov.com`)

## Project Vision
**Learn** (`https://learn.senkrov.com`, `senkrov/learn`, `v0.1.0`) is a serverless interactive learning application where typography and 60fps HTML5 `<canvas>` simulations inhabit a single calm, borderless surface (`#121210` dark default / `#FAF8F4` warm-paper light).

1. **Decisions & Evidence** (*The False-Positive Trap*)
2. **Systems & Bottlenecks** (*Why Systems Jam at 90% Capacity*)
3. **Money & Scale** (*The Compounding Cliff & Silent Drag*)
4. **AI & Computing** (*How AI Actually Picks the Next Word*)

## Architectural & Visual Invariants (Non-Negotiable)
Read **[COURSE_DESIGN.md](./COURSE_DESIGN.md)** before modifying any lesson or engine module.
- **Approved Stack Exception:** Uses React 19 + Tailwind CSS v4 + locally bundled variable WOFF2 typography (`@fontsource-variable/newsreader`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`) paired with pure, renderer-agnostic TypeScript math modules tested via Vitest. Zero external CDN requests.
- **Single Borderless Plane:** Prose and `<canvas>` geometry share one unified `var(--bg)` surface—never multi-box SaaS dashboard cards, nested bordered containers, internal spec eyebrows, widget-manual instructions, `Continue` walls, or detached HTML `<input type="range">` bars.
- **Active 60fps `<canvas>` Engine (`src/engine/`):**
  - `LiveCanvasStage.tsx` + `useCanvasLoop.ts`: `devicePixelRatio`-scaled HiDPI 2D `<canvas>` driven by a clamped `dt` `requestAnimationFrame` loop with zero per-frame React re-renders.
  - `CalibrationLabShell.tsx` + `useScrollChoreography.ts`: Open editorial column alongside an unobstructed full-height `<canvas>` stage on desktop and sticky `46dvh` `<canvas>` stage on mobile.
  - `canvasWidgets.ts`, `spring.ts`, `themeTokens.ts`, `EquationCard.tsx`, `ScrubNumber.tsx`, `LiveTerm.tsx`.
- **Static Cloudflare Workers Deployment & Local Persistence:**
  - Pure client-side static bundle (`dist/`) deployed as Cloudflare Workers Static Assets (`wrangler.jsonc`, `"name": "learn"`, custom domain `"learn.senkrov.com"`, `"workers_dev": false`) via `.github/workflows/deploy.yml`.
  - Multi-learner `UserProgressStoreV2` stored locally under `learn:progress:v1` (`src/lib/progressStore.ts`), plus `@media print` summary (`src/components/layout/MasterySummarySheet.tsx`).

## Verification & Hygiene
- Run `npx tsc --noEmit`, `npm test`, and `npm run build` before finishing changes.
- Keep `.nsx/`, `.tmp/`, `audit/`, `dist/`, `node_modules/`, and `.wrangler/` untracked.
