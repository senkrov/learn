# Learn (`learn.senkrov.com`)

Interactive quantitative essays and 60fps HTML5 `<canvas>` simulations built on a single calm, borderless surface—zero slide decks, zero `Continue` gates, zero detached slider boxes, and zero vaporware.

## Interactive Lessons

1. **The False-Positive Trap** (`#/lesson/the-false-positive-trap` · *Decisions & Evidence*)
   - Why a 90%-accurate screen on a 1-in-100 condition produces 11 false alarms for every real case (`9 / 108 = 8.3%`), explored across 1,000 individual citizens and resolved through two-stage confirmation screening.
2. **Why Systems Jam at 90% Capacity** (`#/lesson/why-systems-jam-at-90-percent` · *Systems & Bottlenecks*)
   - Why highways, ERs, teams, and servers experience an `11.5×` wait-time spike when utilization climbs from `50%` to `92%` under bursty arrivals, and how modest slack pairs with arrival smoothing under a fixed budget.
3. **The Compounding Cliff & Silent Drag** (`#/lesson/the-compounding-cliff` · *Money & Scale*)
   - Why an `8.5%` growth curve looks flat for a decade before going vertical, how a `1.8%` annual fee quietly consumes `44%` of a 35-year nest egg, and how early doubling clocks outpace inflation.
4. **How AI Actually Picks the Next Word** (`#/lesson/how-ai-picks-the-next-word` · *AI & Computing*)
   - How Softmax exponentiation turns a `4.0` vs. `2.0` raw score lead into an `81.1%` selection landslide, how context attention and temperature govern token rolls, and why retrieved source grounding prevents confident hallucinations.

## Architecture

- **`src/engine/`:** HiDPI `devicePixelRatio`-scaled 2D `<canvas>` stage (`LiveCanvasStage`, `useCanvasLoop`), analytical springs (`spring.ts`), borderless tactile canvas rails (`canvasWidgets.ts`), live dark/light CSS token sync (`themeTokens.ts`), atomic live `EquationCard`, inline `ScrubNumber`, and `LiveTerm`.
- **`src/lessons/`:** Four self-contained modules (`false-positive-trap/`, `queue-jam/`, `compounding-cliff/`, `llm-next-word/`), each pairing a pure unit-tested TypeScript math core with a 60fps `<canvas>` simulation.
- **Offline Typography & Persistence:** 100% locally bundled `Newsreader Variable`, `Inter Variable`, and `JetBrains Mono Variable` WOFF2 fonts (zero external network requests), multi-learner `localStorage` (`learn:progress:v1`), and `@media print` summary (`MasterySummarySheet`).

## Local Development & Verification

```bash
npm ci
npm run dev                      # Local dev server on 127.0.0.1:5173
npx tsc --noEmit                 # Strict TypeScript check
npm test                         # Vitest suite (math cores, springs, persistence)
npm run build                    # Production static bundle -> dist/
```
